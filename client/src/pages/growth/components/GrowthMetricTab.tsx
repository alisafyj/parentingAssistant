/**
 * 成长页 - 生长 Tab（曲线 + 历史 + FAB）
 */
import { Image, Text, View } from '@tarojs/components'
import type { GrowthDashboard, GrowthMetric } from '../../../api/growth'
import { GROWTH_ASSETS, GROWTH_METRIC_OPTIONS } from '../constants'
import type { GrowthChartViewData } from '../utils/chart'
import styles from '../index.module.scss'
import { EmptyLine, GrowthStat } from './growth-presentational'

export interface GrowthMetricTabProps {
  growth: GrowthDashboard['growth']
  activeMetric: GrowthMetric
  chartData: GrowthChartViewData
  onMetricChange: (metric: GrowthMetric) => void
  onAddRecord: () => void
  onOpenMilestones: () => void
}

export function GrowthMetricTab({
  growth,
  activeMetric,
  chartData,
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
        />
        <GrowthStat
          icon={GROWTH_ASSETS.height}
          label='身长'
          value={latest.heightCm}
          unit='cm'
          tone='blue'
        />
        <GrowthStat
          icon={GROWTH_ASSETS.head}
          label='头围'
          value={latest.headCircumCm}
          unit='cm'
          tone='purple'
        />
      </View>

      <View className={styles.chartCard}>
        <View className={styles.chartHeader}>
          <View>
            <Text className={styles.chartTitle}>
              {metric.title}
              <Text className={styles.chartTitleEn}>
                {' '}
                (
                {metric.key === 'weightKg'
                  ? 'Weight'
                  : metric.key === 'heightCm'
                    ? 'Height'
                    : 'Head'}
                )
              </Text>
            </Text>
            <Text className={styles.chartSub}>WHO 生长曲线（静态参考线）</Text>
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
        <View className={styles.chartCanvas}>
          <Text className={styles.axisTop}>{chartData.max.toFixed(1)}</Text>
          <Text className={styles.axisBottom}>{chartData.min.toFixed(1)}</Text>
          {[0, 1, 2].map((line) => (
            <View
              key={line}
              className={styles.referenceLine}
              style={{ top: `${22 + line * 22}%` }}
            >
              <Text>{line === 0 ? 'P85' : line === 1 ? 'P50' : 'P15'}</Text>
            </View>
          ))}
          {chartData.points.map((point, index) => {
            const next = chartData.points[index + 1]
            const dx = next ? next.left - point.left : 0
            const dy = next ? next.bottom - point.bottom : 0
            const width = next ? Math.sqrt(dx * dx + dy * dy) : 0
            const angle = next ? Math.atan2(-dy, dx) * (180 / Math.PI) : 0
            return (
              <View key={point.date}>
                {next ? (
                  <View
                    className={styles.chartSegment}
                    style={{
                      left: `${point.left}%`,
                      bottom: `${point.bottom}%`,
                      width: `${width}%`,
                      transform: `rotate(${angle}deg)`,
                      background: metric.color,
                    }}
                  />
                ) : null}
                <View
                  className={styles.chartPoint}
                  style={{
                    left: `${point.left}%`,
                    bottom: `${point.bottom}%`,
                    borderColor: metric.color,
                    background: metric.color,
                  }}
                >
                  {index === chartData.points.length - 1 ? (
                    <Text>
                      {point.value} {metric.unit}
                    </Text>
                  ) : null}
                </View>
              </View>
            )
          })}
        </View>
      </View>

      <View className={styles.entryCard} onClick={onOpenMilestones}>
        <Image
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
          <Text>查看更多 ›</Text>
        </View>
        {growth.history.length ? (
          growth.history.map((record) => (
            <View key={record.id} className={styles.growthHistoryRow}>
              <Text className={styles.dot}>•</Text>
              <Text>{record.recordDate}</Text>
              <Text>{record.weightKg ?? '--'} kg</Text>
              <Text>{record.heightCm ?? '--'} cm</Text>
              <Text>{record.headCircumCm ?? '--'} cm</Text>
              <Text>›</Text>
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
