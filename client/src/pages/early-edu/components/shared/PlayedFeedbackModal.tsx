/**
 * 「我们玩过啦」反馈弹窗。
 */
import { Text, Textarea, View } from '@tarojs/components'
import { useState } from 'react'
import type { PlanItemView } from '../../../../api/education'
import styles from '../../index.module.scss'

const EMOTIONS = ['开心', '专注', '好奇', '一般']

export interface PlayedFeedbackModalProps {
  plan: PlanItemView
  onClose: () => void
  onSubmit: (payload: { emotion?: string; note?: string }) => Promise<void>
}

export function PlayedFeedbackModal({
  plan,
  onClose,
  onSubmit,
}: PlayedFeedbackModalProps) {
  const [emotion, setEmotion] = useState<string>(EMOTIONS[0])
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(): Promise<void> {
    if (submitting) {
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ emotion, note: note.trim() || undefined })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View className={styles.sheetOverlay} catchMove>
      <View className={styles.sheetMask} onClick={onClose} catchMove />
      <View className={styles.feedbackPanel} catchMove>
        <Text className={styles.feedbackTitle}>我们玩过「{plan.title}」啦</Text>
        <Text className={styles.feedbackSub}>记录宝宝的反应，留给成长回忆。</Text>
        <View className={styles.emotionRow}>
          {EMOTIONS.map((item) => (
            <View
              key={item}
              className={`${styles.emotionChip} ${
                emotion === item ? styles.emotionChipActive : ''
              }`}
              onClick={() => setEmotion(item)}
            >
              <Text>{item}</Text>
            </View>
          ))}
        </View>
        <Textarea
          className={styles.feedbackTextarea}
          value={note}
          maxlength={200}
          placeholder='宝宝今天有什么反应？（选填）'
          onInput={(e) => setNote(e.detail.value)}
        />
        <View className={styles.feedbackActions}>
          <View className={styles.cancelButton} onClick={onClose}>
            <Text>取消</Text>
          </View>
          <View className={styles.submitButton} onClick={() => void handleSubmit()}>
            <Text>{submitting ? '保存中...' : '保存记录'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
