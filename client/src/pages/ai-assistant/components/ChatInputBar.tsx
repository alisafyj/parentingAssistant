/**
 * AI 底部输入栏：文本输入 + 按住说话。
 */
import { Input, Text, View } from '@tarojs/components'
import type { ITouchEvent } from '@tarojs/components'
import type { VoiceInputPhase } from '../hooks/use-voice-input'
import styles from '../index.module.scss'

export interface ChatInputBarProps {
  value: string
  disabled: boolean
  isGuest: boolean
  placeholder?: string
  voicePhase: VoiceInputPhase
  onChange: (value: string) => void
  onSubmit: () => void
  onRequireLogin: () => void
  onVoiceTouchStart: (event: ITouchEvent) => void
  onVoiceTouchMove: (event: ITouchEvent) => void
  onVoiceTouchEnd: () => void
  onVoiceTouchCancel: () => void
}

export function ChatInputBar({
  value,
  disabled,
  isGuest,
  placeholder = '输入您的问题...',
  voicePhase,
  onChange,
  onSubmit,
  onRequireLogin,
  onVoiceTouchStart,
  onVoiceTouchMove,
  onVoiceTouchEnd,
  onVoiceTouchCancel,
}: ChatInputBarProps) {
  const voiceRecording = voicePhase === 'recording'
  const voiceBusy = voicePhase !== 'idle'

  return (
    <View className={styles.inputWrap}>
      <View className={styles.inputBox} onClick={isGuest ? onRequireLogin : undefined}>
        <Input
          className={styles.input}
          value={value}
          disabled={isGuest || disabled || voiceBusy}
          placeholder={isGuest ? '登录后提问，AI 为您解答' : placeholder}
          onInput={(event) => onChange(event.detail.value)}
          onConfirm={onSubmit}
        />
        <View
          className={[
            styles.voiceButton,
            voiceRecording ? styles.voiceButtonActive : '',
            disabled || isGuest ? styles.voiceButtonDisabled : '',
          ].join(' ')}
          onTouchStart={onVoiceTouchStart}
          onTouchMove={onVoiceTouchMove}
          onTouchEnd={onVoiceTouchEnd}
          onTouchCancel={onVoiceTouchCancel}
        >
          <Text>{voiceRecording ? '🎙️' : '🎙'}</Text>
        </View>
        <View
          className={`${styles.sendButton} ${
            value.trim() && !disabled && !isGuest && !voiceBusy ? styles.sendButtonActive : ''
          }`}
          onClick={onSubmit}
        >
          <Text>发送</Text>
        </View>
      </View>
    </View>
  )
}
