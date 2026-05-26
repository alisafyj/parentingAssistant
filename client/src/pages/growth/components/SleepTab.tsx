/**
 * 成长页 - 睡眠 Tab 内容
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { GrowthDashboard } from '../../../api/growth'
import { GROWTH_ASSETS } from '../constants'
import { formatHours } from '../utils/date'
import { resolveSleepIcon } from '../utils/icon'
import styles from '../index.module.scss'
import { EmptyLine, RecordSection, StatItem, TimelineRow } from './growth-presentational'

export interface SleepTabProps {
  summary: GrowthDashboard['sleep']
  onStartSleep: () => void
  onHistorySleep: () => void
  onOpenSleepPattern: () => void
}

export function SleepTab({
  summary,
  onStartSleep,
  onHistorySleep,
  onOpenSleepPattern,
}: SleepTabProps) {
  return (
    <View className={styles.tabContent}>
      <View className={styles.sleepActionRow}>
        <View className={styles.primaryActionSleep} onClick={onStartSleep}>
          <MediaImage
            className={`${styles.primaryIcon} ${styles.iconGlyph}`}
            src={GROWTH_ASSETS.startSleep}
            mode='aspectFit'
          />
          <Text>开始睡觉</Text>
        </View>
        <View className={styles.historyAction} onClick={onHistorySleep}>
          <View className={styles.historyIconClip}>
            <MediaImage
              className={styles.iconCircleImg}
              src={GROWTH_ASSETS.sleepHistory}
              mode='aspectFill'
            />
          </View>
          <Text>补录历史</Text>
          <Text>›</Text>
        </View>
      </View>

      <View className={styles.summaryCard}>
        <Text className={styles.summaryTitle}>今日睡眠总览</Text>
        <View className={styles.statGrid}>
          <StatItem
            icon={GROWTH_ASSETS.totalSleep}
            label='总睡眠'
            value={`${formatHours(summary.totalMinutes)} h`}
            color='#418dec'
          />
          <StatItem
            icon={GROWTH_ASSETS.nightSleep}
            label='夜间'
            value={`${formatHours(summary.nightMinutes)} h`}
            color='#2d3454'
          />
          <StatItem
            icon={GROWTH_ASSETS.nap}
            label='小睡'
            value={`${summary.napCount} 次`}
            sub={`(${formatHours(summary.napMinutes)} h)`}
            color='#52bda5'
          />
        </View>
      </View>

      <View
        className={`${styles.entryCard} ${styles.sleepEntry}`}
        onClick={onOpenSleepPattern}
      >
        <View className={styles.entryIconWideClip}>
          <MediaImage
            className={styles.iconCircleImg}
            src={GROWTH_ASSETS.sleepPattern}
            mode='aspectFill'
          />
        </View>
        <View className={styles.entryText}>
          <Text className={styles.entryTitle}>查看睡眠规律</Text>
          <Text className={styles.entrySub}>了解宝宝的睡眠模式与规律</Text>
        </View>
        <Text className={styles.entryArrow}>›</Text>
      </View>

      <RecordSection title='今天'>
        {summary.records.length ? (
          summary.records.map((record) => (
            <TimelineRow
              key={record.id}
              time={record.displayTime}
              icon={resolveSleepIcon(record.displayText)}
              title={record.displayText.replace(/\s[\d.]+h$/, '')}
              value={
                record.durationMin !== null
                  ? `${formatHours(record.durationMin)} h`
                  : '进行中'
              }
            />
          ))
        ) : (
          <EmptyLine text='今天还没有睡眠记录' />
        )}
      </RecordSection>
    </View>
  )
}
