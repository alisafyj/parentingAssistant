/**
 * 单条健康日程卡片
 */
import { Text, View } from '@tarojs/components'
import type { HealthScheduleItemView } from '../../../../api/health-schedule'
import { isScheduleOverdue, statusDisplayLabel } from '../utils/schedule-helpers'
import styles from './ScheduleItemCard.module.scss'

export interface ScheduleItemCardProps {
  item: HealthScheduleItemView
  highlighted?: boolean
  onClick: () => void
}

export function ScheduleItemCard({
  item,
  highlighted = false,
  onClick,
}: ScheduleItemCardProps) {
  const overdue = isScheduleOverdue(item)
  const statusLabel = statusDisplayLabel(item)

  return (
    <View
      id={`schedule-item-${item.id}`}
      className={`${styles.card} ${highlighted ? styles.cardHighlight : ''} ${overdue ? styles.cardOverdue : ''}`}
      onClick={onClick}
    >
      <View className={styles.head}>
        <Text
          className={`${styles.tag} ${item.scheduleType === 'checkup' ? styles.tagCheckup : ''}`}
        >
          {item.scheduleType === 'checkup' ? '儿保' : '疫苗'}
        </Text>
        <Text className={styles.title}>
          {item.title}
          {item.doseLabel ? ` ${item.doseLabel}` : ''}
        </Text>
        <Text className={styles.status}>{statusLabel}</Text>
      </View>
      <Text className={styles.date}>计划日 {item.plannedDate}</Text>
      {item.actualDate ? (
        <Text className={styles.actual}>实际 {item.actualDate}</Text>
      ) : null}
      {overdue ? (
        <Text className={styles.overdueHint}>
          已过计划日，建议联系接种门诊或儿保机构确认安排。
        </Text>
      ) : null}
    </View>
  )
}
