/**
 * 睡眠规律页：周视图热力图 + WHO 推荐对比
 */
import { Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getSleepPattern, type SleepPatternView } from '../../../api/growth'
import { useAppContext } from '../../../context/AppContext'
import { formatHours } from '../utils/date'
import styles from './index.module.scss'

const HEAT_HOURS = [0, 4, 8, 12, 16, 20]

function heatColor(minutes: number): string {
  if (minutes <= 0) {
    return '#eef2f7'
  }
  if (minutes < 20) {
    return '#d8e4ff'
  }
  if (minutes < 45) {
    return '#afc2ff'
  }
  return '#6f7cff'
}

export default function SleepPatternPage() {
  const router = useRouter()
  const { currentBaby, isGuest } = useAppContext()
  const babyId = router.params.babyId ?? currentBaby?.id
  const [weekOffset, setWeekOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pattern, setPattern] = useState<SleepPatternView | null>(null)

  const loadPattern = useCallback(async () => {
    if (isGuest || !babyId) {
      setPattern(createGuestSleepPattern())
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const data = await getSleepPattern(babyId, { weekOffset })
      setPattern(data)
    } catch {
      void Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }, [babyId, isGuest, weekOffset])

  useEffect(() => {
    void loadPattern()
  }, [loadPattern])

  const whoProgress = useMemo(() => {
    if (!pattern) {
      return 0
    }
    const hours = pattern.weeklyAverageMinutes / 60
    const { minHours, maxHours } = pattern.whoRecommendation
    const mid = (minHours + maxHours) / 2
    return Math.min(100, Math.round((hours / mid) * 50))
  }, [pattern])

  if (loading || !pattern) {
    return (
      <View className={styles.page}>
        <View className={styles.backBtn} onClick={() => void Taro.navigateBack()}>
          ‹
        </View>
        <View className={styles.loadingBox}>
          <Text>正在分析睡眠规律...</Text>
        </View>
      </View>
    )
  }

  const maxDaily = Math.max(...pattern.dailyTotals.map((item) => item.totalMinutes), 1)

  return (
    <View className={styles.page}>
      <View className={styles.backBtn} onClick={() => void Taro.navigateBack()}>
        ‹
      </View>

      <View className={styles.hero}>
        <Text className={styles.heroTitle}>睡眠规律</Text>
        <Text className={styles.heroSub}>按小时分布查看本周睡眠模式</Text>
      </View>

      <View className={styles.weekSwitch}>
        <Text
          onClick={() => setWeekOffset((prev) => Math.max(-12, prev - 1))}
        >
          ‹ 上周
        </Text>
        <Text className={styles.weekRange}>
          {pattern.weekStart} ~ {pattern.weekEnd}
        </Text>
        <Text
          onClick={() => setWeekOffset((prev) => Math.min(0, prev + 1))}
        >
          下周 ›
        </Text>
      </View>

      <View className={styles.card}>
        <Text className={styles.cardTitle}>本周概览</Text>
        <View className={styles.summaryRow}>
          <View className={styles.summaryItem}>
            <Text className={styles.summaryLabel}>日均睡眠</Text>
            <Text className={styles.summaryValue}>
              {formatHours(pattern.weeklyAverageMinutes)} h
            </Text>
          </View>
          <View className={styles.summaryItem}>
            <Text className={styles.summaryLabel}>推荐区间</Text>
            <Text className={styles.summaryValue}>
              {pattern.whoRecommendation.minHours}-{pattern.whoRecommendation.maxHours} h
            </Text>
          </View>
        </View>
        <View className={styles.whoBarWrap}>
          <View className={styles.whoBarTrack}>
            <View className={styles.whoBarFill} style={{ width: `${whoProgress}%` }} />
          </View>
          <Text className={styles.whoBarHint}>{pattern.whoRecommendation.label}</Text>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.cardTitle}>每日总睡眠</Text>
        <View className={styles.dailyBars}>
          {pattern.dailyTotals.map((day) => (
            <View key={day.date} className={styles.dailyBarItem}>
              <Text className={styles.dailyBarValue}>
                {formatHours(day.totalMinutes)}h
              </Text>
              <View
                className={styles.dailyBar}
                style={{
                  height: `${Math.max(12, (day.totalMinutes / maxDaily) * 140)}rpx`,
                }}
              />
              <Text className={styles.dailyBarLabel}>{day.weekdayLabel.replace('周', '')}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.cardTitle}>睡眠热力图（24h）</Text>
        <View className={styles.heatmap}>
          <View className={styles.heatmapHours}>
            {HEAT_HOURS.map((hour) => (
              <Text key={hour} className={styles.heatmapHourLabel}>
                {hour}
              </Text>
            ))}
          </View>
          <View className={styles.heatmapBody}>
            <View className={styles.weekdayCol}>
              {pattern.weekdayLabels.map((label) => (
                <Text key={label} className={styles.weekdayLabel}>
                  {label.replace('周', '')}
                </Text>
              ))}
            </View>
            <View className={styles.dayCols}>
              {pattern.weekdayLabels.map((_, weekday) => (
                <View key={weekday} className={styles.dayCol}>
                  {Array.from({ length: 24 }, (_, hour) => {
                    const cell = pattern.heatmap.find(
                      (item) => item.weekday === weekday && item.hour === hour,
                    )
                    return (
                      <View
                        key={hour}
                        className={styles.heatCell}
                        style={{ background: heatColor(cell?.minutes ?? 0) }}
                      />
                    )
                  })}
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      <View className={styles.card}>
        <Text className={styles.cardTitle}>规律解读</Text>
        <View className={styles.insightList}>
          {pattern.insights.map((item) => (
            <View key={item} className={styles.insightItem}>
              <Text>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}

function createGuestSleepPattern(): SleepPatternView {
  const heatmap = Array.from({ length: 7 }, (_, weekday) =>
    Array.from({ length: 24 }, (_, hour) => ({
      weekday,
      hour,
      minutes: hour >= 21 || hour <= 6 ? 45 : hour >= 13 && hour <= 15 ? 30 : 0,
    })),
  ).flat()

  return {
    weekStart: '2026-05-19',
    weekEnd: '2026-05-25',
    weekdayLabels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    heatmap,
    dailyTotals: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(
      (weekdayLabel, weekday) => ({
        date: `2026-05-${19 + weekday}`,
        weekday,
        weekdayLabel,
        totalMinutes: 720 + weekday * 10,
      }),
    ),
    weeklyAverageMinutes: 750,
    whoRecommendation: {
      minHours: 12,
      maxHours: 16,
      label: '4-11 月龄推荐 12-16 小时/天',
    },
    insights: [
      '本周日均 12.5 小时，落在推荐区间内。',
      '夜间睡眠集中在 21:00-07:00，小睡多出现在午后。',
    ],
  }
}
