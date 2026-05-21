/**
 * AI 助手主页面 Hook。
 */
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AiMessageRole,
  AiSafetyFlag,
  createAiSession,
  getAiSession,
  sendAiMessage,
  type AiMessageView,
  type EmergencyResponse,
} from '../../../api/ai'
import { useAppContext } from '../../../context/AppContext'
import type { AiPresetCategoryKey } from '../types'
import { checkEmergencyKeyword } from '../utils/emergency-keyword'

export interface UseAiAssistantPageResult {
  activeCategory: AiPresetCategoryKey
  presetExpanded: boolean
  presetCollapsed: boolean
  inputValue: string
  messages: AiMessageView[]
  emergency: EmergencyResponse | null
  generating: boolean
  isGuest: boolean
  babyLabel: string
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

export function useAiAssistantPage(): UseAiAssistantPageResult {
  const { currentBaby, isGuest, refreshCurrentBabyWeekAge } = useAppContext()
  const [sessionId, setSessionId] = useState('')
  const [activeCategory, setActiveCategory] = useState<AiPresetCategoryKey>('feeding')
  const [presetExpanded, setPresetExpanded] = useState(false)
  const [presetCollapsed, setPresetCollapsed] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [messages, setMessages] = useState<AiMessageView[]>([])
  const [emergency, setEmergency] = useState<EmergencyResponse | null>(null)
  const [generating, setGenerating] = useState(false)

  const babyLabel = useMemo(() => {
    if (!currentBaby?.weekNumber && currentBaby?.weekNumber !== 0) {
      return '欢迎来到 AI 助手。'
    }
    return `宝宝第 ${currentBaby.weekNumber} 周啦！`
  }, [currentBaby?.weekNumber])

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

  const loadSessionFromRoute = useCallback(async () => {
    const params = Taro.getCurrentInstance().router?.params
    const routeSessionId = params?.sessionId
    if (!routeSessionId || isGuest) {
      return
    }
    const detail = await getAiSession(routeSessionId)
    setSessionId(detail.id)
    setMessages(detail.messages)
    setPresetCollapsed(detail.messages.length > 0)
  }, [isGuest])

  useEffect(() => {
    void loadSessionFromRoute()
  }, [loadSessionFromRoute])

  useDidShow(() => {
    if (!isGuest) {
      void refreshCurrentBabyWeekAge()
    }
  })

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

  const sendQuestion = useCallback(
    async (question?: string) => {
      if (isGuest) {
        requireLogin()
        return
      }
      const content = (question ?? inputValue).trim()
      if (!content || generating) {
        return
      }

      const localMessage = createLocalUserMessage(content)
      setInputValue('')
      setPresetCollapsed(true)
      setMessages((prev) => [...prev, localMessage])

      const localEmergency = checkEmergencyKeyword(content)
      if (localEmergency) {
        setEmergency(localEmergency)
        return
      }

      setGenerating(true)
      try {
        const id = await ensureSession()
        const result = await sendAiMessage(id, content)
        if (result.emergency) {
          setEmergency(result.emergency)
        }
        if (result.contextExpired) {
          void Taro.showToast({ title: '已开启新的上下文', icon: 'none' })
        }
        setMessages((prev) => [
          ...prev.filter((item) => item.id !== localMessage.id),
          result.userMessage,
          result.assistantMessage,
        ])
      } finally {
        setGenerating(false)
      }
    },
    [ensureSession, generating, inputValue, isGuest, requireLogin],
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

  return {
    activeCategory,
    presetExpanded,
    presetCollapsed,
    inputValue,
    messages,
    emergency,
    generating,
    isGuest,
    babyLabel,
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
  }
}
