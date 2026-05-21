/**
 * AI 消息列表。
 */
import { Text, View } from '@tarojs/components'
import {
  AiMessageRole,
  AiSafetyFlag,
  type AiMessageView,
  type FivePartAnswer,
} from '../../../api/ai'
import { FivePartAnswerCard } from './FivePartAnswerCard'
import styles from '../index.module.scss'

export interface MessageListProps {
  messages: AiMessageView[]
  generating: boolean
  streamingText: string
  onFollowUpClick: (question: string) => void
}

function isFivePartAnswer(value: unknown): value is FivePartAnswer {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'possibleReasons' in value &&
      'suggestedActions' in value,
  )
}

export function MessageList({
  messages,
  generating,
  streamingText,
  onFollowUpClick,
}: MessageListProps) {
  return (
    <View className={styles.messageList}>
      {messages.map((message) => {
        const isUser = message.role === AiMessageRole.USER
        if (
          message.role === AiMessageRole.ASSISTANT &&
          message.safetyFlag === AiSafetyFlag.NORMAL &&
          isFivePartAnswer(message.structuredContent)
        ) {
          return (
            <View key={message.id} className={styles.aiMessageRow}>
              <View className={styles.robotAvatarSmall}>
                <Text>🤖</Text>
              </View>
              <FivePartAnswerCard
                answer={message.structuredContent}
                onFollowUpClick={onFollowUpClick}
              />
            </View>
          )
        }

        return (
          <View
            key={message.id}
            className={`${styles.messageRow} ${isUser ? styles.messageRowUser : ''}`}
          >
            <View className={`${styles.textBubble} ${isUser ? styles.userBubble : ''}`}>
              <Text>{message.content}</Text>
            </View>
          </View>
        )
      })}

      {generating ? (
        <View className={styles.aiMessageRow}>
          <View className={styles.robotAvatarSmall}>
            <Text>🤖</Text>
          </View>
          <View className={styles.streamingBubble}>
            <Text className={styles.streamingText}>
              {streamingText || '正在整理回答...'}
            </Text>
            <Text className={styles.streamingCursor}>|</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}
