/**
 * 游戏互动弹窗：「今天试试这个 / 开始互动」统一入口，含玩法摘要与玩过反馈。
 */
import { ScrollView, Text, Textarea, View } from '@tarojs/components'
import { useState } from 'react'
import type { PlanItemView } from '../../../../api/education'
import { ContentCoverImage } from '../../../../components/business/ContentCoverImage'
import { MODULE_EMOJI, TAB_BAR_SAFE_HEIGHT } from '../../constants'
import styles from '../../index.module.scss'

const EMOTIONS = [
  { key: '开心', emoji: '😊' },
  { key: '专注', emoji: '🧐' },
  { key: '好奇', emoji: '👀' },
  { key: '一般', emoji: '😐' },
]

export interface PlayedFeedbackModalProps {
  plan: PlanItemView
  onClose: () => void
  onSubmit: (payload: { emotion?: string; note?: string }) => Promise<void>
  onViewDetail?: (gameId: string) => void
}

export function PlayedFeedbackModal({
  plan,
  onClose,
  onSubmit,
  onViewDetail,
}: PlayedFeedbackModalProps) {
  const [emotion, setEmotion] = useState<string>(EMOTIONS[0].key)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const summary = plan.purpose ?? plan.description ?? '和宝宝一起完成这个小游戏，观察 TA 的反应。'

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
      <View
        className={styles.interactPanel}
        catchMove
        style={{ paddingBottom: TAB_BAR_SAFE_HEIGHT }}
      >
        <View className={styles.sheetHandle} />
        <ScrollView className={styles.interactScroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.interactCoverWrap}>
            <ContentCoverImage
              src={plan.coverImage}
              fallbackText={MODULE_EMOJI[plan.module ?? ''] ?? '⭐'}
              imageClassName={styles.interactCoverImage}
              wrapClassName={styles.interactCoverFallback}
            />
          </View>

          <View className={styles.interactHeader}>
            <Text className={styles.interactTitle}>{plan.title}</Text>
            <Text className={styles.modulePill}>{plan.moduleLabel}</Text>
          </View>

          <Text className={styles.interactDuration}>
            ⏱ 建议时长 {plan.durationMin ?? 10} 分钟
          </Text>
          <Text className={styles.interactSummary}>{summary}</Text>

          <View className={styles.interactTipCard}>
            <Text className={styles.interactTipTitle}>怎么玩</Text>
            <Text className={styles.interactTipText}>
              在安静、安全的环境下陪宝宝完成。若宝宝状态不佳，可随时暂停，改天再试。
            </Text>
          </View>

          <Text className={styles.interactSectionLabel}>宝宝今天的状态</Text>
          <View className={styles.emotionRow}>
            {EMOTIONS.map((item) => (
              <View
                key={item.key}
                className={`${styles.emotionChip} ${
                  emotion === item.key ? styles.emotionChipActive : ''
                }`}
                onClick={() => setEmotion(item.key)}
              >
                <Text className={styles.emotionEmoji}>{item.emoji}</Text>
                <Text>{item.key}</Text>
              </View>
            ))}
          </View>

          <Textarea
            className={styles.feedbackTextarea}
            value={note}
            maxlength={200}
            placeholder='记录宝宝的小反应或你的观察（选填）'
            onInput={(e) => setNote(e.detail.value)}
          />
        </ScrollView>

        <View className={styles.interactFooter}>
          {plan.gameId && onViewDetail ? (
            <View
              className={styles.interactSecondaryBtn}
              onClick={() => onViewDetail(plan.gameId!)}
            >
              <Text>查看完整玩法</Text>
            </View>
          ) : null}
          <View className={styles.interactPrimaryBtn} onClick={() => void handleSubmit()}>
            <Text>{submitting ? '保存中…' : '我们玩过啦 ✓'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
