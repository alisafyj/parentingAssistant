/**
 * 胎教活动列表卡片：封面、收藏与点击进详情。
 */
import { Text, View } from '@tarojs/components'
import type { WeeklyPlanView } from '../../../../api/education'
import { ContentCoverImage } from '../../../../components/business/ContentCoverImage'
import {
  PRENATAL_EDU_TYPE_LABEL,
  resolvePrenatalEduTypeEmoji,
} from '../../constants'
import styles from '../../index.module.scss'

type PrenatalActivity = NonNullable<
  WeeklyPlanView['prenatalPlan']
>['activities'][number]

export interface PrenatalEduActivityCardProps {
  activity: PrenatalActivity
  isFavorite: boolean
  onOpen: (code: string) => void
  onToggleFavorite: (activity: PrenatalActivity) => void
}

export function PrenatalEduActivityCard({
  activity,
  isFavorite,
  onOpen,
  onToggleFavorite,
}: PrenatalEduActivityCardProps) {
  const typeLabel =
    PRENATAL_EDU_TYPE_LABEL[
      activity.type as keyof typeof PRENATAL_EDU_TYPE_LABEL
    ]
  const typeEmoji = resolvePrenatalEduTypeEmoji(activity.type)

  const handleFavoriteClick = (event: { stopPropagation: () => void }) => {
    event.stopPropagation()
    onToggleFavorite(activity)
  }

  return (
    <View
      className={styles.prenatalEduCard}
      onClick={() => onOpen(activity.code)}
    >
      <View className={styles.prenatalEduCover}>
        <ContentCoverImage
          src={activity.coverImage}
          fallbackText={typeEmoji}
          imageClassName={styles.prenatalEduCoverImage}
          wrapClassName={styles.prenatalEduCoverFallback}
          mode='aspectFill'
        />
      </View>
      <View className={styles.prenatalEduCardBody}>
        <View className={styles.prenatalEduCardHead}>
          <Text className={styles.prenatalEduTitle}>{activity.title}</Text>
          <View className={styles.prenatalEduCardActions}>
            {typeLabel ? (
              <Text className={styles.prenatalEduTypeTag}>{typeLabel}</Text>
            ) : null}
            <View
              className={styles.prenatalEduFavoriteBtn}
              onClick={handleFavoriteClick}
            >
              <Text className={styles.prenatalEduFavoriteIcon}>
                {isFavorite ? '★' : '☆'}
              </Text>
            </View>
          </View>
        </View>
        <Text className={styles.prenatalEduMeta}>
          约 {activity.durationMin} 分钟 · 点击查看步骤
        </Text>
      </View>
    </View>
  )
}
