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

  const progressPercent =
    summary.totalCount > 0
      ? Math.round((summary.completedCount / summary.totalCount) * 100)
      : 0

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
      <View className={styles.heroGlow} />
      <View className={styles.progressRow}>
        <View>
          <Text className={styles.eyebrow}>VACCINE & CHECKUP</Text>
          <Text className={styles.progressLabel}>健康日程进度</Text>
        </View>
        <View className={styles.percentBadge}>
          <Text className={styles.percentValue}>{progressPercent}%</Text>
          <Text className={styles.percentLabel}>完成</Text>
        </View>
      </View>

      <View className={styles.statGrid}>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>
            {summary.completedCount}/{summary.totalCount}
          </Text>
          <Text className={styles.statLabel}>总进度</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>
            {summary.vaccineCompleted}/{summary.vaccineTotal}
          </Text>
          <Text className={styles.statLabel}>疫苗</Text>
        </View>
        <View className={styles.statCard}>
          <Text className={styles.statValue}>
            {summary.checkupCompleted}/{summary.checkupTotal}
          </Text>
          <Text className={styles.statLabel}>儿保</Text>
        </View>
      </View>

      {summary.skippedCount > 0 ? (
        <Text className={styles.subStats}>已跳过 {summary.skippedCount} 项，可在筛选中查看</Text>
      ) : null}

      {summary.nextItem ? (
        <View
          className={styles.nextCard}
          onClick={onNextClick}
        >
          <Text className={styles.nextKicker}>下一项</Text>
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
