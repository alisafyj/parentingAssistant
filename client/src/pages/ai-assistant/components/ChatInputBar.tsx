/**
 * AI 底部输入栏。
 */
import { Input, Text, View } from '@tarojs/components'
import styles from '../index.module.scss'

export interface ChatInputBarProps {
  value: string
  disabled: boolean
  isGuest: boolean
  onChange: (value: string) => void
  onSubmit: () => void
  onRequireLogin: () => void
}

export function ChatInputBar({
  value,
  disabled,
  isGuest,
  onChange,
  onSubmit,
  onRequireLogin,
}: ChatInputBarProps) {
  return (
    <View className={styles.inputWrap}>
      <View className={styles.inputBox} onClick={isGuest ? onRequireLogin : undefined}>
        <Input
          className={styles.input}
          value={value}
          disabled={isGuest || disabled}
          placeholder={isGuest ? '登录后提问，AI 为您解答' : '输入您的问题...'}
          onInput={(event) => onChange(event.detail.value)}
          onConfirm={onSubmit}
        />
        <View className={styles.voicePlaceholder}>
          <Text>🎙</Text>
        </View>
        <View
          className={`${styles.sendButton} ${
            value.trim() && !disabled && !isGuest ? styles.sendButtonActive : ''
          }`}
          onClick={onSubmit}
        >
          <Text>发送</Text>
        </View>
      </View>
    </View>
  )
}
