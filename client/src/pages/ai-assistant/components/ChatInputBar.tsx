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
  onVoiceTouchStart,
  onVoiceTouchMove,
  onVoiceTouchEnd,
  onVoiceTouchCancel,
}: ChatInputBarProps) {
  const voiceRecording = voicePhase === 'recording'
  const voiceBusy = voicePhase !== 'idle'

  return (
    <View className={styles.inputWrap}>
      <View className={styles.inputBox}>
        <Input
          className={styles.input}
          value={value}
          disabled={disabled || voiceBusy}
          placeholder={isGuest ? '紧急情况可直接输入，普通问题登录后提问' : placeholder}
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
            value.trim() && !disabled && !voiceBusy ? styles.sendButtonActive : ''
          }`}
          onClick={(event) => {
            event.stopPropagation()
            onSubmit()
          }}
        >
          <Text>发送</Text>
        </View>
      </View>
    </View>
  )
}
