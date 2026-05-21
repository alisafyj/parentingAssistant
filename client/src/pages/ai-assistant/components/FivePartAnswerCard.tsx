/**
 * 五段式 AI 回答卡片。
 */
import { Text, View } from '@tarojs/components'
import type { FivePartAnswer } from '../../../api/ai'
import styles from '../index.module.scss'

export interface FivePartAnswerCardProps {
  answer: FivePartAnswer
  onFollowUpClick: (question: string) => void
}

interface AnswerSectionProps {
  title: string
  items: string[]
  danger?: boolean
}

function AnswerSection({ title, items, danger = false }: AnswerSectionProps) {
  if (items.length === 0) {
    return null
  }

  return (
    <View className={`${styles.answerSection} ${danger ? styles.answerSectionDanger : ''}`}>
      <Text className={styles.answerSectionTitle}>{title}</Text>
      {items.map((item) => (
        <Text key={item} className={styles.answerBullet}>
          • {item}
        </Text>
      ))}
    </View>
  )
}

export function FivePartAnswerCard({
  answer,
  onFollowUpClick,
}: FivePartAnswerCardProps) {
  return (
    <View className={styles.answerCard}>
      <Text className={styles.answerDisclaimer}>{answer.disclaimer}</Text>
      <AnswerSection title='可能原因' items={answer.possibleReasons} />
      <AnswerSection title='建议做' items={answer.suggestedActions} />
      <AnswerSection title='不建议做' items={answer.avoidActions} />
      <AnswerSection title='危险信号' items={answer.dangerSignals} danger />
      <AnswerSection title='权威来源' items={answer.sources} />
      {answer.followUps.length > 0 ? (
        <View className={styles.followUpRow}>
          {answer.followUps.map((question) => (
            <View
              key={question}
              className={styles.followUpChip}
              onClick={() => onFollowUpClick(question)}
            >
              <Text>{question}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
