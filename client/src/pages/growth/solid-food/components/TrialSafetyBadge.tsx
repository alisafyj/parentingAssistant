/**
 * 排敏安全状态徽章。
 */
import { Text, View } from '@tarojs/components'
import type { SolidFoodTrialSafetyStatus } from '../../../../api/nutrition'
import { safetyStatusLabel } from '../utils/solid-food-format'
import styles from '../index.module.scss'

export interface TrialSafetyBadgeProps {
  status: SolidFoodTrialSafetyStatus
  compact?: boolean
}

const STATUS_CLASS: Record<SolidFoodTrialSafetyStatus, string> = {
  safe: styles.trialBadgeSafe,
  observing: styles.trialBadgeObserving,
  paused: styles.trialBadgePaused,
}

export function TrialSafetyBadge({ status, compact = false }: TrialSafetyBadgeProps) {
  return (
    <View className={`${styles.trialBadge} ${STATUS_CLASS[status]} ${compact ? styles.trialBadgeCompact : ''}`}>
      <Text>{safetyStatusLabel(status)}</Text>
    </View>
  )
}
