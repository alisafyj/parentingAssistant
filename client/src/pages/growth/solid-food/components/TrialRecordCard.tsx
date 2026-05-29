/**
 * 排敏记录列表项。
 */
import { Text, View } from '@tarojs/components'
import type { SolidFoodTrialRecordItem } from '../../../../api/nutrition'
import { MediaImage } from '../../../../components/base/MediaImage'
import {
  formatFirstLastRange,
  reactionLabel,
} from '../utils/solid-food-format'
import styles from '../index.module.scss'
import { FoodAvatar } from './FoodAvatar'
import { TrialSafetyBadge } from './TrialSafetyBadge'

export interface TrialRecordCardProps {
  item: SolidFoodTrialRecordItem
  onClick: (foodKey: string) => void
}

export function TrialRecordCard({ item, onClick }: TrialRecordCardProps) {
  return (
    <View className={styles.trialRecordCard} onClick={() => onClick(item.foodKey)}>
      {item.latestPhotoUrl ? (
        <MediaImage
          className={styles.trialRecordPhoto}
          src={item.latestPhotoUrl}
          mode='aspectFill'
        />
      ) : (
        <FoodAvatar
          name={item.foodName}
          category={item.category ?? undefined}
          imageUrl={item.coverUrl}
          size='md'
          className={styles.trialRecordAvatar}
        />
      )}
      <View className={styles.trialRecordBody}>
        <View className={styles.trialRecordTop}>
          <Text className={styles.trialRecordName}>{item.foodName}</Text>
          <TrialSafetyBadge status={item.safetyStatus} compact />
        </View>
        <Text className={styles.trialRecordMeta}>
          {formatFirstLastRange(item.firstTriedAt, item.lastTriedAt)}
        </Text>
        <View className={styles.trialRecordBottom}>
          <Text className={styles.trialRecordReaction}>
            最近：{reactionLabel(item.lastReaction)} · 共 {item.trialCount} 次
          </Text>
          {item.hasPhoto ? <Text className={styles.trialPhotoMark}>📷</Text> : null}
        </View>
      </View>
    </View>
  )
}
