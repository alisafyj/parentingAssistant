/**
 * 生长曲线图表数据模型（纯函数，供 Canvas 绘制）
 */
import type { GrowthDashboard, GrowthMetric } from '../../../api/growth'

export interface ChartCoord {
  month: number
  value: number
}

export interface ChartUserPoint extends ChartCoord {
  date: string
  percentile: number | null
  isLatest: boolean
}

export interface GrowthChartModel {
  unit: string
  yDomain: { min: number; max: number }
  xDomain: { min: number; max: number }
  xTicks: Array<{ month: number; label: string }>
  yTicks: number[]
  /** WHO P3–P97 正常范围 */
  normalBand: { upper: ChartCoord[]; lower: ChartCoord[] } | null
  /** WHO P50 中位线 */
  medianLine: ChartCoord[]
  userLine: ChartCoord[]
  userPoints: ChartUserPoint[]
  hasUserData: boolean
  hasReference: boolean
}

/** @deprecated 兼容旧引用，请使用 GrowthChartModel */
export interface ChartPointView {
  date: string
  value: number
  percentile: number | null
  left: number
  bottom: number
  ageMonths: number
}

/** @deprecated 兼容旧引用 */
export interface ChartReferenceLineView {
  label: string
  color: string
  dashed: boolean
  points: Array<{ left: number; bottom: number; value: number }>
}

/** @deprecated 兼容旧引用 */
export interface GrowthChartViewData {
  chart: GrowthDashboard['growth']['charts'][GrowthMetric] | undefined
  points: ChartPointView[]
  referenceLines: ChartReferenceLineView[]
  min: number
  max: number
  minMonth: number
  maxMonth: number
  model: GrowthChartModel
}

const Y_PADDING_RATIO = 0.1
const X_PADDING_MONTHS = 0.4

function monthAgeAt(birthDate: string, recordDate: string): number {
  const birth = new Date(`${birthDate}T00:00:00`)
  const target = new Date(`${recordDate}T00:00:00`)
  const dayDiff = (target.getTime() - birth.getTime()) / 86_400_000
  return Math.max(0, Number((dayDiff / 30.4375).toFixed(2)))
}

function currentMonthAge(birthDate: string): number {
  return monthAgeAt(birthDate, new Date().toISOString().slice(0, 10))
}

function findReferenceLine(
  lines: GrowthDashboard['growth']['charts'][GrowthMetric]['referenceLines'] | undefined,
  label: string,
): ChartCoord[] {
  const line = lines?.find((item) => item.label === label)
  return (line?.points ?? []).map((point) => ({
    month: point.month,
    value: point.value,
  }))
}

function computeDomain(values: number[], paddingRatio: number, minSpan: number): {
  min: number
  max: number
} {
  if (!values.length) {
    return { min: 0, max: 1 }
  }
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const span = Math.max(rawMax - rawMin, minSpan)
  const pad = span * paddingRatio
  return {
    min: rawMin - pad,
    max: rawMax + pad,
  }
}

function buildXTicks(minMonth: number, maxMonth: number): Array<{ month: number; label: string }> {
  const span = maxMonth - minMonth
  const step = span <= 5 ? 1 : span <= 12 ? 2 : 3
  const ticks: Array<{ month: number; label: string }> = []
  const start = Math.max(0, Math.ceil(minMonth))
  const end = Math.floor(maxMonth)
  for (let month = start; month <= end; month += step) {
    ticks.push({ month, label: `${month}月` })
  }
  if (!ticks.length) {
    ticks.push({ month: Math.round(minMonth), label: `${Math.round(minMonth)}月` })
  }
  return ticks
}

function buildYTicks(min: number, max: number): number[] {
  const span = max - min
  const step = span / 4
  return Array.from({ length: 5 }, (_, index) =>
    Number((min + step * index).toFixed(1)),
  )
}

export function buildGrowthChartModel(
  dashboard: GrowthDashboard | null | undefined,
  activeMetric: GrowthMetric,
  birthDate?: string,
): GrowthChartModel {
  const chart = dashboard?.growth?.charts?.[activeMetric]
  const userPointsRaw = chart?.points ?? []
  const birth = birthDate ?? dashboard?.baby?.birthDate
  const referenceLines = chart?.referenceLines ?? []

  const userPoints: ChartUserPoint[] = userPointsRaw.map((point, index) => {
    const month = birth ? monthAgeAt(birth, point.date) : index
    return {
      date: point.date,
      value: point.value,
      percentile: point.percentile ?? null,
      month,
      isLatest: index === userPointsRaw.length - 1,
    }
  })

  const userMonths = userPoints.map((point) => point.month)
  const refMonths = referenceLines.flatMap((line) => line.points.map((point) => point.month))
  const fallbackMonth = birth ? currentMonthAge(birth) : 6

  const xValues = [...userMonths, ...refMonths]
  const xDomainRaw =
    xValues.length > 0
      ? computeDomain(xValues, 0, 1)
      : {
          min: Math.max(0, fallbackMonth - 2),
          max: Math.min(24, fallbackMonth + 2),
        }

  const xDomain = {
    min: Math.max(0, xDomainRaw.min - X_PADDING_MONTHS),
    max: Math.min(24, Math.max(xDomainRaw.max + X_PADDING_MONTHS, xDomainRaw.min + 1)),
  }

  const p3 = findReferenceLine(referenceLines, 'P3')
  const p97 = findReferenceLine(referenceLines, 'P97')
  const p50 = findReferenceLine(referenceLines, 'P50')

  const normalBand =
    p3.length >= 2 && p97.length >= 2 ? { upper: p97, lower: p3 } : null
  const medianLine = p50.length >= 2 ? p50 : []

  const yValues = [
    ...userPoints.map((point) => point.value),
    ...referenceLines.flatMap((line) => line.points.map((point) => point.value)),
  ]
  const minSpan =
    activeMetric === 'weightKg' ? 0.8 : activeMetric === 'heightCm' ? 4 : 2
  const yDomain = computeDomain(yValues, Y_PADDING_RATIO, minSpan)

  return {
    unit: chart?.unit ?? (activeMetric === 'weightKg' ? 'kg' : 'cm'),
    yDomain,
    xDomain,
    xTicks: buildXTicks(xDomain.min, xDomain.max),
    yTicks: buildYTicks(yDomain.min, yDomain.max),
    normalBand,
    medianLine,
    userLine: userPoints.map(({ month, value }) => ({ month, value })),
    userPoints,
    hasUserData: userPoints.length > 0,
    hasReference: Boolean(normalBand || medianLine.length >= 2),
  }
}

/** 兼容旧 Hook 返回值结构 */
export function buildGrowthChartViewData(
  dashboard: GrowthDashboard | null | undefined,
  activeMetric: GrowthMetric,
  birthDate?: string,
): GrowthChartViewData {
  const model = buildGrowthChartModel(dashboard, activeMetric, birthDate)
  const chart = dashboard?.growth?.charts?.[activeMetric]

  return {
    chart,
    points: model.userPoints.map((point) => ({
      date: point.date,
      value: point.value,
      percentile: point.percentile,
      ageMonths: point.month,
      left: 0,
      bottom: 0,
    })),
    referenceLines: [],
    min: model.yDomain.min,
    max: model.yDomain.max,
    minMonth: model.xDomain.min,
    maxMonth: model.xDomain.max,
    model,
  }
}

export function formatPercentile(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return '--'
  }
  return `WHO P${Math.round(value)}`
}

/** 曲线数据签名，用于判断是否需要重新导出图片，避免父组件重渲染导致闪烁 */
export function buildGrowthChartModelSignature(
  metricKey: string,
  model: GrowthChartModel,
  accentColor: string,
): string {
  const coordKey = (coords: ChartCoord[]) =>
    coords.map((c) => `${c.month},${c.value}`).join(';')

  return JSON.stringify({
    metricKey,
    accentColor,
    unit: model.unit,
    xDomain: model.xDomain,
    yDomain: model.yDomain,
    yTicks: model.yTicks,
    xTickMonths: model.xTicks.map((t) => t.month),
    normalUpper: model.normalBand ? coordKey(model.normalBand.upper) : '',
    normalLower: model.normalBand ? coordKey(model.normalBand.lower) : '',
    median: coordKey(model.medianLine),
    userLine: coordKey(model.userLine),
    userPoints: model.userPoints
      .map((p) => `${p.date}:${p.value}:${p.isLatest}`)
      .join(';'),
    hasUserData: model.hasUserData,
    hasReference: model.hasReference,
  })
}
