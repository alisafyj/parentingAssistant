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
  const isCompleted = item.status === 'completed'
  const isSkipped = item.status === 'skipped'
  const statusClass = isCompleted
    ? styles.statusDone
    : isSkipped
      ? styles.statusMuted
      : overdue
        ? styles.statusOverdue
        : styles.statusOpen

  return (
    <View
      id={`schedule-item-${item.id}`}
      className={`${styles.card} ${highlighted ? styles.cardHighlight : ''} ${overdue ? styles.cardOverdue : ''} ${isCompleted ? styles.cardDone : ''}`}
      onClick={onClick}
    >
      <View
        className={`${styles.timelineDot} ${item.scheduleType === 'checkup' ? styles.timelineDotCheckup : ''}`}
      />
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
        <Text className={`${styles.status} ${statusClass}`}>{statusLabel}</Text>
      </View>
      <View className={styles.dateRow}>
        <Text className={styles.dateLabel}>计划日</Text>
        <Text className={styles.date}>{item.plannedDate}</Text>
      </View>
      {item.actualDate ? (
        <View className={styles.dateRow}>
          <Text className={styles.dateLabel}>实际</Text>
          <Text className={styles.actual}>{item.actualDate}</Text>
        </View>
      ) : null}
      {overdue ? (
        <Text className={styles.overdueHint}>
          已过计划日，建议联系接种门诊或儿保机构确认安排。
        </Text>
      ) : null}
    </View>
  )
}
