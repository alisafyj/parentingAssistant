/**
 * 进度表顶部 Hero：总进度与下一项
 */
import { Text, View } from '@tarojs/components'
import type { HealthScheduleSummaryView } from '../../../../api/health-schedule'
import { formatNextItemTitle } from '../utils/schedule-helpers'
import styles from './ScheduleHero.module.scss'

export interface ScheduleHeroProps {
  summary: HealthScheduleSummaryView | null
  onNextClick?: () => void
}

export function ScheduleHero({ summary, onNextClick }: ScheduleHeroProps) {
  if (!summary) {
    return null
  }

  const toneClass =
    summary.nextStatusTone === 'overdue'
      ? styles.heroOverdue
      : summary.nextStatusTone === 'today'
        ? styles.heroToday
        : summary.nextStatusTone === 'all_done'
          ? styles.heroDone
          : styles.heroNormal

  return (
    <View className={`${styles.hero} ${toneClass}`}>
      <View className={styles.progressRow}>
        <Text className={styles.progressLabel}>健康日程进度</Text>
        <Text className={styles.progressValue}>
          已完成 {summary.completedCount} / {summary.totalCount}
        </Text>
      </View>
      <Text className={styles.subStats}>
        疫苗 {summary.vaccineCompleted}/{summary.vaccineTotal} · 儿保{' '}
        {summary.checkupCompleted}/{summary.checkupTotal}
        {summary.skippedCount > 0 ? ` · 已跳过 ${summary.skippedCount}` : ''}
      </Text>

      {summary.nextItem ? (
        <View
          className={styles.nextCard}
          onClick={onNextClick}
        >
          <Text className={styles.nextTitle}>{formatNextItemTitle(summary.nextItem)}</Text>
          <Text className={styles.nextMeta}>
            计划日 {summary.nextItem.plannedDate}
            {summary.nextCountdownText ? ` · ${summary.nextCountdownText}` : ''}
          </Text>
          {summary.nextItem.tips ? (
            <Text className={styles.nextTips}>{summary.nextItem.tips}</Text>
          ) : null}
        </View>
      ) : (
        <Text className={styles.allDone}>当前没有待完成项，继续保持记录即可。</Text>
      )}
    </View>
  )
}
