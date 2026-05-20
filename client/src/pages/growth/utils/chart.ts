/**
 * 生长曲线图表坐标计算（纯函数）
 */
import type { GrowthDashboard, GrowthMetric } from '../../../api/growth'

export interface ChartPointView {
  date: string
  value: number
  left: number
  bottom: number
}

export interface GrowthChartViewData {
  chart: GrowthDashboard['growth']['charts'][GrowthMetric] | undefined
  points: ChartPointView[]
  min: number
  max: number
}

export function buildGrowthChartViewData(
  dashboard: GrowthDashboard | null | undefined,
  activeMetric: GrowthMetric,
): GrowthChartViewData {
  const chart = dashboard?.growth.charts[activeMetric]
  const points = chart?.points ?? []
  const values = [
    ...points.map((point) => point.value),
    ...(chart?.referenceLines ?? []).flatMap((line) =>
      line.points.map((point) => point.value),
    ),
  ]
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1
  const range = Math.max(1, max - min)
  return {
    chart,
    points: points.map((point, index) => ({
      ...point,
      left: points.length <= 1 ? 50 : (index / (points.length - 1)) * 100,
      bottom: ((point.value - min) / range) * 76 + 8,
    })),
    min,
    max,
  }
}
