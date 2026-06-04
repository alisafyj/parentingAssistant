/**
 * AI 助手主页面 Hook。
 */
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AiMessageRole,
  AiSafetyFlag,
  createAiSession,
  getAiPresetQuestions,
  getAiSession,
  sendAiMessageStream,
  type AiMessageView,
  type EmergencyResponse,
  type SendAiMessageResult,
} from '../../../api/ai'
import type { AiPresetQuestionCategory } from '../types'
import { useAppContext } from '../../../context/AppContext'
import type { AiPresetCategoryKey } from '../types'
import { checkEmergencyKeyword } from '../utils/emergency-keyword'
import { consumeBabyProfileChanged } from '../../../utils/baby-profile-changed'
import {
  consumeAiPendingPrompt,
  consumeAiPendingSession,
} from '../../../utils/tab-navigation-intent'
import { useVoiceInput } from './use-voice-input'

export interface UseAiAssistantPageResult {
  activeCategory: AiPresetCategoryKey
  presetExpanded: boolean
  presetCollapsed: boolean
  inputValue: string
  messages: AiMessageView[]
  streamingText: string
  emergency: EmergencyResponse | null
  generating: boolean
  isGuest: boolean
  babyLabel: string
  inputPlaceholder: string
  presetCategories: AiPresetQuestionCategory[]
  setInputValue: (value: string) => void
  setActiveCategory: (key: AiPresetCategoryKey) => void
  togglePresetExpanded: () => void
  expandCollapsedPreset: () => void
  requireLogin: () => void
  startNewSession: () => Promise<void>
  openToolbox: () => void
  openHistory: () => void
  sendQuestion: (question?: string) => Promise<void>
  closeEmergency: () => void
  callEmergency: () => void
  voicePhase: ReturnType<typeof useVoiceInput>['phase']
  voicePartialText: string
  voiceCancelHint: boolean
  isVoiceActive: boolean
  handleVoiceTouchStart: ReturnType<typeof useVoiceInput>['handleVoiceTouchStart']
  handleVoiceTouchMove: ReturnType<typeof useVoiceInput>['handleVoiceTouchMove']
  handleVoiceTouchEnd: ReturnType<typeof useVoiceInput>['handleVoiceTouchEnd']
  handleVoiceTouchCancel: ReturnType<typeof useVoiceInput>['handleVoiceTouchCancel']
}

function createLocalUserMessage(content: string): AiMessageView {
  return {
    id: `local-${Date.now()}`,
    role: AiMessageRole.USER,
    content,
    safetyFlag: AiSafetyFlag.NORMAL,
    createdAt: new Date().toISOString(),
  }
}

const TYPEWRITER_INTERVAL_MS = 24
const TYPEWRITER_STEP = 2

export function useAiAssistantPage(): UseAiAssistantPageResult {
  const { currentBaby, isGuest, refreshCurrentBabyWeekAge } = useAppContext()
  const [sessionId, setSessionId] = useState('')
  const [activeCategory, setActiveCategory] = useState<AiPresetCategoryKey>('feeding')
  const [presetCategories, setPresetCategories] = useState<AiPresetQuestionCategory[]>([])
  const [babyLabel, setBabyLabel] = useState('欢迎来到 AI 助手。')
  const [profileMode, setProfileMode] = useState<'born' | 'due'>('born')
  const [presetExpanded, setPresetExpanded] = useState(false)
  const [presetCollapsed, setPresetCollapsed] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [messages, setMessages] = useState<AiMessageView[]>([])
  const [streamingText, setStreamingText] = useState('')
  const [emergency, setEmergency] = useState<EmergencyResponse | null>(null)
  const [generating, setGenerating] = useState(false)
  const streamingTargetRef = useRef('')
  const streamingDisplayedRef = useRef('')
  const typingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const typingCompleteResolverRef = useRef<(() => void) | null>(null)
  const generatingRef = useRef(false)
  const sendQuestionRef = useRef<(question?: string) => Promise<void>>(async () => {})
  const loadSessionByIdRef = useRef<(sessionId: string) => Promise<void>>(
    async () => {},
  )

  const inputPlaceholder = useMemo(
    () =>
      profileMode === 'due'
        ? '可以问孕期准备、产检、胎动、待产包、新生儿照护等问题'
        : '输入您的问题...',
    [profileMode],
  )

  const loadPresetQuestions = useCallback(async () => {
    if (isGuest || !currentBaby?.id) {
      return
    }
    try {
      const data = await getAiPresetQuestions(currentBaby.id)
      setProfileMode(data.profileMode)
      setBabyLabel(data.babyLabel)
      const categories: AiPresetQuestionCategory[] = data.categories.map((item) => ({
        key: item.key,
        label: item.label,
        icon: item.icon ?? '💬',
        questions: item.questions,
      }))
      setPresetCategories(categories)
      setActiveCategory((prev) => {
        if (categories.some((c) => c.key === prev)) {
          return prev
        }
        return categories[0]?.key ?? prev
      })
    } catch {
      /* 保留上次预设或本地兜底 */
    }
  }, [currentBaby?.id, isGuest])

  const requireLogin = useCallback(() => {
    void Taro.showModal({
      title: '登录后使用 AI 助手',
      content: '同步宝宝周龄后，AI 可以结合宝宝阶段给出更贴近的科普参考。',
      confirmText: '去登录',
      cancelText: '先看看',
      success: (res) => {
        if (res.confirm) {
          void Taro.reLaunch({ url: '/pages/welcome/index' })
        }
      },
    })
  }, [])

  const stopTypewriter = useCallback(() => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current)
      typingTimerRef.current = null
    }
  }, [])

  const resolveTypingComplete = useCallback(() => {
    typingCompleteResolverRef.current?.()
    typingCompleteResolverRef.current = null
  }, [])

  const resetTypewriter = useCallback(() => {
    stopTypewriter()
    streamingTargetRef.current = ''
    streamingDisplayedRef.current = ''
    setStreamingText('')
    resolveTypingComplete()
  }, [resolveTypingComplete, stopTypewriter])

  const loadSessionById = useCallback(
    async (targetSessionId: string) => {
      const detail = await getAiSession(targetSessionId)
      setSessionId(detail.id)
      setMessages(detail.messages)
      setPresetCollapsed(detail.messages.length > 0)
      setEmergency(null)
      resetTypewriter()
    },
    [resetTypewriter],
  )

  loadSessionByIdRef.current = loadSessionById

  const loadSessionFromRoute = useCallback(async () => {
    const params = Taro.getCurrentInstance().router?.params
    const routeSessionId = params?.sessionId
    if (!routeSessionId || isGuest) {
      return
    }
    await loadSessionById(routeSessionId)
  }, [isGuest, loadSessionById])

  useEffect(() => {
    void loadSessionFromRoute()
  }, [loadSessionFromRoute])

  const startTypewriter = useCallback(() => {
    if (typingTimerRef.current) {
      return
    }

    typingTimerRef.current = setInterval(() => {
      const targetText = streamingTargetRef.current
      const displayedText = streamingDisplayedRef.current

      if (displayedText.length >= targetText.length) {
        stopTypewriter()
        resolveTypingComplete()
        return
      }

      const nextText = targetText.slice(
        0,
        Math.min(displayedText.length + TYPEWRITER_STEP, targetText.length),
      )
      streamingDisplayedRef.current = nextText
      setStreamingText(nextText)
    }, TYPEWRITER_INTERVAL_MS)
  }, [resolveTypingComplete, stopTypewriter])

  const updateTypewriterTarget = useCallback(
    (targetText: string) => {
      if (targetText.length < streamingTargetRef.current.length) {
        streamingDisplayedRef.current = ''
        setStreamingText('')
      }
      streamingTargetRef.current = targetText
      startTypewriter()
    },
    [startTypewriter],
  )

  const waitTypewriterComplete = useCallback(() => {
    if (streamingDisplayedRef.current.length >= streamingTargetRef.current.length) {
      return Promise.resolve()
    }

    return new Promise<void>((resolve) => {
      typingCompleteResolverRef.current = resolve
      startTypewriter()
    })
  }, [startTypewriter])

  useEffect(() => resetTypewriter, [resetTypewriter])

  useEffect(() => {
    generatingRef.current = generating
  }, [generating])

  const ensureSession = useCallback(async () => {
    if (sessionId) {
      return sessionId
    }
    const detail = await createAiSession(currentBaby?.id)
    setSessionId(detail.id)
    return detail.id
  }, [currentBaby?.id, sessionId])

  const startNewSession = useCallback(async () => {
    if (isGuest) {
      requireLogin()
      return
    }
    const detail = await createAiSession(currentBaby?.id)
    setSessionId(detail.id)
    setMessages([])
    resetTypewriter()
    setEmergency(null)
    setPresetCollapsed(false)
    setInputValue('')
    void Taro.showToast({ title: '已开启新对话', icon: 'success' })
  }, [currentBaby?.id, isGuest, requireLogin])

  const openToolbox = useCallback(() => {
    void Taro.showToast({ title: '工具箱即将上线', icon: 'none' })
  }, [])

  const openHistory = useCallback(() => {
    if (isGuest) {
      requireLogin()
      return
    }
    void Taro.navigateTo({ url: '/pages/ai-assistant/history/index' })
  }, [isGuest, requireLogin])

  const pendingCareTopicRef = useRef<string | undefined>(undefined)

  const sendQuestion = useCallback(
    async (question?: string, careTopicCode?: string) => {
      const content = (question ?? inputValue).trim()
      if (!content || generating) {
        return
      }

      const localEmergency = checkEmergencyKeyword(content)
      if (localEmergency) {
        setInputValue('')
        setEmergency(localEmergency)
        if (!isGuest) {
          setPresetCollapsed(true)
          setMessages((prev) => [...prev, createLocalUserMessage(content)])
        }
        return
      }

      if (isGuest) {
        requireLogin()
        return
      }

      const localMessage = createLocalUserMessage(content)
      setInputValue('')
      setPresetCollapsed(true)
      setMessages((prev) => [...prev, localMessage])

      setGenerating(true)
      resetTypewriter()
      try {
        const id = await ensureSession()
        let finalResult: SendAiMessageResult | null = null
        const topicCode = careTopicCode ?? pendingCareTopicRef.current
        pendingCareTopicRef.current = undefined
        await sendAiMessageStream(id, content, {
          onMeta: (data) => {
            if (data.contextExpired) {
              void Taro.showToast({ title: '已开启新的上下文', icon: 'none' })
            }
          },
          onDelta: ({ displayText }) => {
            updateTypewriterTarget(displayText)
          },
          onEmergency: (data) => {
            setEmergency(data.emergency)
            resetTypewriter()
            setMessages((prev) => [
              ...prev.filter((item) => item.id !== localMessage.id),
              data.userMessage,
              data.assistantMessage,
            ])
          },
          onDone: (data) => {
            finalResult = data
          },
          onError: (message) => {
            resetTypewriter()
            void Taro.showToast({ title: message, icon: 'none' })
          },
        }, { careTopicCode: topicCode })
        await waitTypewriterComplete()
        if (finalResult) {
          setMessages((prev) => [
            ...prev.filter((item) => item.id !== localMessage.id),
            finalResult.userMessage,
            finalResult.assistantMessage,
          ])
        }
      } finally {
        setGenerating(false)
        resetTypewriter()
      }
    },
    [
      ensureSession,
      generating,
      inputValue,
      isGuest,
      requireLogin,
      resetTypewriter,
      updateTypewriterTarget,
      waitTypewriterComplete,
    ],
  )

  const togglePresetExpanded = useCallback(() => {
    setPresetExpanded((prev) => !prev)
  }, [])

  const expandCollapsedPreset = useCallback(() => {
    setPresetCollapsed(false)
  }, [])

  const closeEmergency = useCallback(() => {
    setEmergency(null)
  }, [])

  const callEmergency = useCallback(() => {
    if (!emergency?.phone) {
      return
    }
    void Taro.makePhoneCall({ phoneNumber: emergency.phone })
  }, [emergency?.phone])

  const handleVoiceRecognized = useCallback((text: string) => {
    setInputValue(text)
    void sendQuestionRef.current(text)
  }, [])

  const voice = useVoiceInput({
    disabled: generating,
    isGuest,
    onRequireLogin: requireLogin,
    onRecognized: handleVoiceRecognized,
  })

  sendQuestionRef.current = sendQuestion

  useEffect(() => {
    void loadPresetQuestions()
  }, [loadPresetQuestions])

  useDidShow(() => {
    if (consumeBabyProfileChanged()) {
      setSessionId('')
      setMessages([])
      setPresetCollapsed(false)
    }
    if (!isGuest) {
      void refreshCurrentBabyWeekAge()
      void loadPresetQuestions()
    }
    const pendingSessionId = consumeAiPendingSession()
    if (pendingSessionId && !isGuest) {
      void loadSessionByIdRef.current(pendingSessionId)
      return
    }
    const pending = consumeAiPendingPrompt()
    if (!pending?.prompt || isGuest || generatingRef.current) {
      return
    }
    pendingCareTopicRef.current = pending.careTopicCode
    void sendQuestionRef.current(pending.prompt)
  })

  return {
    activeCategory,
    presetExpanded,
    presetCollapsed,
    inputValue,
    messages,
    streamingText,
    emergency,
    generating,
    isGuest,
    babyLabel,
    inputPlaceholder,
    presetCategories,
    setInputValue,
    setActiveCategory,
    togglePresetExpanded,
    expandCollapsedPreset,
    requireLogin,
    startNewSession,
    openToolbox,
    openHistory,
    sendQuestion,
    closeEmergency,
    callEmergency,
    voicePhase: voice.phase,
    voicePartialText: voice.partialText,
    voiceCancelHint: voice.cancelHint,
    isVoiceActive: voice.isVoiceActive,
    handleVoiceTouchStart: voice.handleVoiceTouchStart,
    handleVoiceTouchMove: voice.handleVoiceTouchMove,
    handleVoiceTouchEnd: voice.handleVoiceTouchEnd,
    handleVoiceTouchCancel: voice.handleVoiceTouchCancel,
  }
}
