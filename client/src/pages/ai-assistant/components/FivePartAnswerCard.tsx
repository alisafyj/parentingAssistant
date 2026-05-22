/**
 * 通用结构化 AI 回答卡片。
 */
import { Text, View } from '@tarojs/components'
import type { AiAnswerSection, AiStructuredAnswer } from '../../../api/ai'
import styles from '../index.module.scss'

const ANSWER_TYPE_LABEL_MAP: Record<AiStructuredAnswer['answerType'], string> = {
  symptom: '症状分析',
  advice: '咨询建议',
  howto: '操作方法',
  knowledge: '知识科普',
}

export interface StructuredAnswerCardProps {
  answer: AiStructuredAnswer
  onFollowUpClick: (question: string) => void
}

interface AnswerSectionProps {
  section: AiAnswerSection
}

function AnswerSection({ section }: AnswerSectionProps) {
  if (section.items.length === 0) {
    return null
  }

  const isWarning = section.level === 'warning'

  return (
    <View className={`${styles.answerSection} ${isWarning ? styles.answerSectionDanger : ''}`}>
      <Text className={styles.answerSectionTitle}>{section.title}</Text>
      {section.items.map((item) => (
        <Text key={item} className={styles.answerBullet}>
          • {item}
        </Text>
      ))}
    </View>
  )
}

export function StructuredAnswerCard({
  answer,
  onFollowUpClick,
}: StructuredAnswerCardProps) {
  return (
    <View className={styles.answerCard}>
      <View className={styles.answerMetaRow}>
        <Text className={styles.answerTypeBadge}>
          {ANSWER_TYPE_LABEL_MAP[answer.answerType]}
        </Text>
      </View>
      <Text className={styles.answerDisclaimer}>{answer.disclaimer}</Text>
      {answer.sections.map((section) => (
        <AnswerSection key={section.key} section={section} />
      ))}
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
