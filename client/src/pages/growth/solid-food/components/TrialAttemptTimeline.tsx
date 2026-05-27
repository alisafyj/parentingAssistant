/**
 * 单食物尝试时间线。
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import type { SolidFoodTrialAttemptItem } from '../../../../api/nutrition'
import { MediaImage } from '../../../../components/base/MediaImage'
import { formatDateTime, reactionEmoji } from '../utils/solid-food-format'
import styles from '../index.module.scss'

export interface TrialAttemptTimelineProps {
  attempts: SolidFoodTrialAttemptItem[]
  onAddPhoto?: (payload: {
    planId: string
    foodName: string
    photoUrl: string | null
    photoNote: string | null
  }) => void
  foodName?: string
}

function isAbnormalReaction(reaction: SolidFoodTrialAttemptItem['reaction']): boolean {
  return (
    reaction === 'rash' ||
    reaction === 'vomit' ||
    reaction === 'diarrhea' ||
    reaction === 'other'
  )
}

export function TrialAttemptTimeline({
  attempts,
  onAddPhoto,
  foodName = '',
}: TrialAttemptTimelineProps) {
  if (!attempts.length) {
    return (
      <View className={styles.trialEmptyHint}>
        <Text>还没有尝试记录</Text>
      </View>
    )
  }

  function handlePreviewPhoto(url: string): void {
    void Taro.previewImage({ urls: [url], current: url })
  }

  return (
    <View className={styles.trialTimeline}>
      {attempts.map((attempt) => {
        const abnormal = isAbnormalReaction(attempt.reaction)
        const note =
          attempt.photoNote?.trim() ||
          attempt.reactionNote?.trim() ||
          attempt.note?.trim()

        return (
          <View key={attempt.id} className={styles.trialTimelineItem}>
            <View className={styles.trialTimelineHead}>
              <Text className={styles.trialTimelineTime}>
                {formatDateTime(attempt.eatenAt)} · {attempt.weekdayLabel}
              </Text>
              <View
                className={`${styles.trialReactionTag} ${
                  abnormal ? styles.trialReactionTagWarn : ''
                }`}
              >
                <Text>
                  {reactionEmoji(attempt.reaction)} {attempt.reactionLabel}
                </Text>
              </View>
            </View>
            <Text className={styles.trialTimelineAmount}>
              {attempt.grams != null ? `${attempt.grams}g` : '份量未记录'}
              {attempt.isNewFood ? ' · 新食物首日' : ''}
            </Text>
            {attempt.photoUrl ? (
              <View
                className={styles.trialTimelinePhotoWrap}
                onClick={() => handlePreviewPhoto(attempt.photoUrl!)}
              >
                <MediaImage
                  className={styles.trialTimelinePhoto}
                  src={attempt.photoUrl}
                  mode='aspectFill'
                />
              </View>
            ) : onAddPhoto ? (
              <View
                className={styles.trialTimelineAddPhoto}
                onClick={() =>
                  onAddPhoto({
                    planId: attempt.id,
                    foodName,
                    photoUrl: null,
                    photoNote: null,
                  })
                }
              >
                <Text>补拍照片 ›</Text>
              </View>
            ) : null}
            {note ? <Text className={styles.trialTimelineNote}>{note}</Text> : null}
            <Text className={styles.trialTimelineSource}>
              来自：{attempt.source === 'manual' ? '食物库补录' : '本周计划打卡'}
            </Text>
          </View>
        )
      })}
    </View>
  )
}
