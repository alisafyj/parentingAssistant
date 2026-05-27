/**
 * AI 助手语音输入：RecorderManager 录音 + 服务端转写（个人小程序可用）。
 */
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ITouchEvent } from '@tarojs/components'
import { speechToText } from '../../../api/ai'
import {
  createVoiceRecorder,
  ensureMicrophonePermission,
  isVoiceRecordSupported,
  VOICE_RECORD_OPTIONS,
} from '../utils/voice-recorder'

export type VoiceInputPhase = 'idle' | 'recording' | 'recognizing'

export interface UseVoiceInputOptions {
  disabled: boolean
  isGuest: boolean
  onRequireLogin: () => void
  /** 识别成功且未取消时回调 */
  onRecognized: (text: string) => void
}

export interface UseVoiceInputResult {
  phase: VoiceInputPhase
  partialText: string
  cancelHint: boolean
  isVoiceActive: boolean
  handleVoiceTouchStart: (event: ITouchEvent) => void
  handleVoiceTouchMove: (event: ITouchEvent) => void
  handleVoiceTouchEnd: () => void
  handleVoiceTouchCancel: () => void
}

const CANCEL_SLIDE_THRESHOLD_PX = 48

export function useVoiceInput(options: UseVoiceInputOptions): UseVoiceInputResult {
  const { disabled, isGuest, onRequireLogin, onRecognized } = options
  const [phase, setPhase] = useState<VoiceInputPhase>('idle')
  const [partialText, setPartialText] = useState('')
  const [cancelHint, setCancelHint] = useState(false)

  const recorderRef = useRef<Taro.RecorderManager | null>(null)
  const touchStartYRef = useRef(0)
  const cancelledRef = useRef(false)
  const onRecognizedRef = useRef(onRecognized)
  onRecognizedRef.current = onRecognized

  const resetVoiceState = useCallback(() => {
    setPhase('idle')
    setPartialText('')
    setCancelHint(false)
    cancelledRef.current = false
  }, [])

  const transcribeFile = useCallback(
    async (tempFilePath: string) => {
      setPhase('recognizing')
      setPartialText('正在识别语音...')
      try {
        const result = await speechToText(tempFilePath)
        const text = result.text.trim()
        resetVoiceState()
        if (!text) {
          void Taro.showToast({ title: '未识别到内容，请重试', icon: 'none' })
          return
        }
        onRecognizedRef.current(text)
      } catch {
        resetVoiceState()
      }
    },
    [resetVoiceState],
  )

  const ensureRecorder = useCallback(() => {
    if (recorderRef.current) {
      return recorderRef.current
    }
    const recorder = createVoiceRecorder({
      onStart: () => {
        setPhase('recording')
        setPartialText('')
      },
      onStop: (result) => {
        if (cancelledRef.current) {
          resetVoiceState()
          return
        }
        if (!result.tempFilePath || result.duration < 500) {
          resetVoiceState()
          void Taro.showToast({ title: '录音时间太短', icon: 'none' })
          return
        }
        void transcribeFile(result.tempFilePath)
      },
      onError: (message) => {
        resetVoiceState()
        void Taro.showToast({ title: message || '录音失败', icon: 'none' })
      },
    })
    recorderRef.current = recorder
    return recorder
  }, [resetVoiceState, transcribeFile])

  const stopRecording = useCallback(() => {
    recorderRef.current?.stop()
  }, [])

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true
    recorderRef.current?.stop()
    resetVoiceState()
    void Taro.showToast({ title: '已取消', icon: 'none' })
  }, [resetVoiceState])

  const handleVoiceTouchStart = useCallback(
    async (event: ITouchEvent) => {
      if (disabled) {
        return
      }
      if (isGuest) {
        onRequireLogin()
        return
      }
      if (!isVoiceRecordSupported()) {
        void Taro.showToast({ title: '语音输入仅支持微信小程序', icon: 'none' })
        return
      }

      const allowed = await ensureMicrophonePermission()
      if (!allowed) {
        return
      }

      const recorder = ensureRecorder()
      if (!recorder) {
        void Taro.showToast({ title: '当前环境不支持录音', icon: 'none' })
        return
      }

      touchStartYRef.current = event.touches[0]?.clientY ?? 0
      cancelledRef.current = false
      setCancelHint(false)

      try {
        recorder.start(VOICE_RECORD_OPTIONS)
      } catch {
        resetVoiceState()
        void Taro.showToast({ title: '无法启动录音', icon: 'none' })
      }
    },
    [disabled, ensureRecorder, isGuest, onRequireLogin, resetVoiceState],
  )

  const handleVoiceTouchMove = useCallback(
    (event: ITouchEvent) => {
      if (phase !== 'recording') {
        return
      }
      const currentY = event.touches[0]?.clientY ?? touchStartYRef.current
      const shouldCancel = touchStartYRef.current - currentY >= CANCEL_SLIDE_THRESHOLD_PX
      setCancelHint(shouldCancel)
      cancelledRef.current = shouldCancel
    },
    [phase],
  )

  const handleVoiceTouchEnd = useCallback(() => {
    if (phase === 'idle') {
      return
    }
    if (phase === 'recognizing') {
      return
    }
    if (cancelledRef.current) {
      cancelRecording()
      return
    }
    stopRecording()
  }, [cancelRecording, phase, stopRecording])

  const handleVoiceTouchCancel = useCallback(() => {
    if (phase === 'idle' || phase === 'recognizing') {
      return
    }
    cancelRecording()
  }, [cancelRecording, phase])

  useEffect(() => {
    return () => {
      if (phase === 'recording') {
        cancelledRef.current = true
        recorderRef.current?.stop()
      }
    }
  }, [phase])

  return {
    phase,
    partialText,
    cancelHint,
    isVoiceActive: phase !== 'idle',
    handleVoiceTouchStart,
    handleVoiceTouchMove,
    handleVoiceTouchEnd,
    handleVoiceTouchCancel,
  }
}
