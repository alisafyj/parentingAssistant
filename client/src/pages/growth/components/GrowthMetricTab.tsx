/**
 * 成长页 - 生长 Tab（WHO 曲线 + 历史 + FAB）
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { GrowthDashboard, GrowthMetric } from '../../../api/growth'
import { GROWTH_ASSETS, GROWTH_METRIC_OPTIONS } from '../constants'
import type { GrowthChartViewData } from '../utils/chart'
import { GrowthChart } from './GrowthChart'
import styles from '../index.module.scss'
import { EmptyLine, GrowthStat } from './growth-presentational'

export interface GrowthMetricTabProps {
  growth: GrowthDashboard['growth']
  activeMetric: GrowthMetric
  chartData: GrowthChartViewData
  /** 记录弹窗打开时隐藏曲线，避免与遮罩层叠 */
  chartObscured?: boolean
  onMetricChange: (metric: GrowthMetric) => void
  onAddRecord: () => void
  onOpenMilestones: () => void
}

export function GrowthMetricTab({
  growth,
  activeMetric,
  chartData,
  chartObscured = false,
  onMetricChange,
  onAddRecord,
  onOpenMilestones,
}: GrowthMetricTabProps) {
  const latest = growth.latest
  const metric = GROWTH_METRIC_OPTIONS.find((item) => item.key === activeMetric)!

  return (
    <View className={styles.tabContent}>
      <View className={styles.growthStats}>
        <GrowthStat
          icon={GROWTH_ASSETS.weight}
          label='体重'
          value={latest.weightKg}
          unit='kg'
          tone='green'
          percentile={latest.percentiles?.weightKg}
        />
        <GrowthStat
          icon={GROWTH_ASSETS.height}
          label='身长'
          value={latest.heightCm}
          unit='cm'
          tone='blue'
          percentile={latest.percentiles?.heightCm}
        />
        <GrowthStat
          icon={GROWTH_ASSETS.head}
          label='头围'
          value={latest.headCircumCm}
          unit='cm'
          tone='purple'
          percentile={latest.percentiles?.headCircumCm}
        />
      </View>

      <View className={styles.chartCard}>
        <View className={styles.chartHeader}>
          <View>
            <Text className={styles.chartTitle}>
              {metric.title}
              <Text className={styles.chartTitleEn}> (WHO)</Text>
            </Text>
            <Text className={styles.chartSub}>
              灰色区域为 WHO 正常范围，虚线为同龄中位线
            </Text>
          </View>
          <View className={styles.metricSwitch}>
            {GROWTH_METRIC_OPTIONS.map((item) => (
              <Text
                key={item.key}
                className={activeMetric === item.key ? styles.metricActive : ''}
                onClick={() => onMetricChange(item.key)}
              >
                {item.title}
              </Text>
            ))}
          </View>
        </View>
        <GrowthChart
          model={chartData.model}
          accentColor={metric.color}
          metricKey={activeMetric}
          obscured={chartObscured}
          emptyHint={`记录第一次${metric.title}数据吧`}
          onAddRecord={onAddRecord}
        />
      </View>

      <View className={styles.entryCard} onClick={onOpenMilestones}>
        <MediaImage
          className={styles.entryIconMilestone}
          src={GROWTH_ASSETS.milestoneTree}
          mode='aspectFit'
        />
        <View className={styles.entryText}>
          <Text className={styles.entryTitle}>里程碑技能树</Text>
          <Text className={styles.entrySub}>探索宝宝的成长里程碑</Text>
        </View>
        <Text className={styles.entryArrow}>›</Text>
      </View>

      <View className={styles.historyCard}>
        <View className={styles.historyHeader}>
          <Text>生长记录</Text>
          <Text>近 6 个月</Text>
        </View>
        {growth.history.length ? (
          growth.history.map((record) => (
            <View key={record.id} className={styles.growthHistoryRow}>
              <Text className={styles.dot}>•</Text>
              <Text>{record.recordDate}</Text>
              <Text>{record.weightKg ?? '--'} kg</Text>
              <Text>{record.heightCm ?? '--'} cm</Text>
              <Text>{record.headCircumCm ?? '--'} cm</Text>
            </View>
          ))
        ) : (
          <EmptyLine text='记录第一次生长数据吧' />
        )}
      </View>

      <View className={styles.fab} onClick={onAddRecord}>
        <Text>＋</Text>
      </View>
    </View>
  )
}
