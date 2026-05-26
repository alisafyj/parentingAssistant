/**
 * 生长曲线 Canvas 组件
 */
import { Canvas, Text, View } from '@tarojs/components'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { GrowthChartModel } from '../utils/chart'
import {
  GROWTH_CHART_CANVAS_PREFIX,
  renderGrowthChart,
} from '../utils/growth-chart-draw'
import styles from '../index.module.scss'

export interface GrowthChartProps {
  model: GrowthChartModel
  accentColor: string
  metricKey: string
  emptyHint: string
  onAddRecord: () => void
}

export function GrowthChart({
  model,
  accentColor,
  metricKey,
  emptyHint,
  onAddRecord,
}: GrowthChartProps) {
  const canvasId = useMemo(
    () => `${GROWTH_CHART_CANVAS_PREFIX}_${metricKey}`,
    [metricKey],
  )
  const [ready, setReady] = useState(false)

  const paint = useCallback(async () => {
    if (!model.hasUserData && !model.hasReference) {
      return
    }
    try {
      await renderGrowthChart(canvasId, model, accentColor)
      setReady(true)
    } catch {
      setReady(false)
    }
  }, [accentColor, canvasId, model])

  useEffect(() => {
    const timer = setTimeout(() => {
      void paint()
    }, 32)
    return () => clearTimeout(timer)
  }, [paint])

  const showEmpty = !model.hasUserData

  return (
    <View className={styles.chartCanvasWrap}>
      <Canvas
        type='2d'
        id={canvasId}
        canvasId={canvasId}
        className={styles.chartCanvas2d}
      />
      <View className={styles.chartLegend}>
        <View className={styles.chartLegendItem}>
          <View className={styles.chartLegendBand} />
          <Text>WHO 正常范围</Text>
        </View>
        <View className={styles.chartLegendItem}>
          <View className={styles.chartLegendMedian} />
          <Text>P50 中位</Text>
        </View>
        <View className={styles.chartLegendItem}>
          <View
            className={styles.chartLegendUser}
            style={{ background: accentColor }}
          />
          <Text>宝宝数据</Text>
        </View>
      </View>
      {showEmpty ? (
        <View className={styles.chartEmptyOverlay}>
          <Text>{emptyHint}</Text>
          <Text className={styles.chartEmptyAction} onClick={onAddRecord}>
            立即添加 ›
          </Text>
        </View>
      ) : null}
      {!ready && model.hasReference ? (
        <View className={styles.chartLoadingHint}>
          <Text>绘制曲线中...</Text>
        </View>
      ) : null}
    </View>
  )
}
