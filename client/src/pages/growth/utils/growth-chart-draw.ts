/**
 * 生长曲线 Canvas 绘制（WHO 区间带 + P50 + 用户曲线）
 */
import Taro from '@tarojs/taro'
import type { ChartCoord, GrowthChartModel } from './chart'

export const GROWTH_CHART_CANVAS_PREFIX = 'growthChartCanvas'

/** 固定离屏画布 id，避免切换指标时反复挂载 Canvas 引发闪动 */
export const GROWTH_CHART_OFFSCREEN_CANVAS_ID = `${GROWTH_CHART_CANVAS_PREFIX}_offscreen`

export interface ChartLayout {
  width: number
  height: number
  plotLeft: number
  plotTop: number
  plotWidth: number
  plotHeight: number
  xMin: number
  xMax: number
  yMin: number
  yMax: number
}

const GRID_COLOR = 'rgba(90, 105, 125, 0.12)'
const BAND_FILL = 'rgba(152, 162, 179, 0.16)'
const MEDIAN_COLOR = 'rgba(120, 130, 145, 0.75)'
const AXIS_COLOR = '#9ba2ad'
const LABEL_COLOR = '#7b8494'

function buildLayout(width: number, height: number, model: GrowthChartModel): ChartLayout {
  const plotLeft = 42
  const plotTop = 16
  const plotRight = 14
  const plotBottom = 30
  return {
    width,
    height,
    plotLeft,
    plotTop,
    plotWidth: Math.max(40, width - plotLeft - plotRight),
    plotHeight: Math.max(40, height - plotTop - plotBottom),
    xMin: model.xDomain.min,
    xMax: model.xDomain.max,
    yMin: model.yDomain.min,
    yMax: model.yDomain.max,
  }
}

function mapX(month: number, layout: ChartLayout): number {
  const span = Math.max(layout.xMax - layout.xMin, 0.0001)
  return layout.plotLeft + ((month - layout.xMin) / span) * layout.plotWidth
}

function mapY(value: number, layout: ChartLayout): number {
  const span = Math.max(layout.yMax - layout.yMin, 0.0001)
  return (
    layout.plotTop +
    layout.plotHeight -
    ((value - layout.yMin) / span) * layout.plotHeight
  )
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  points: ChartCoord[],
  layout: ChartLayout,
  style: {
    color: string
    width: number
    dash?: number[]
  },
): void {
  if (points.length < 2) {
    return
  }
  ctx.save()
  ctx.beginPath()
  points.forEach((point, index) => {
    const x = mapX(point.month, layout)
    const y = mapY(point.value, layout)
    if (index === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  })
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.width
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (style.dash?.length) {
    ctx.setLineDash(style.dash)
  }
  ctx.stroke()
  ctx.restore()
}

function fillBand(
  ctx: CanvasRenderingContext2D,
  upper: ChartCoord[],
  lower: ChartCoord[],
  layout: ChartLayout,
): void {
  if (upper.length < 2 || lower.length < 2) {
    return
  }
  ctx.save()
  ctx.beginPath()
  upper.forEach((point, index) => {
    const x = mapX(point.month, layout)
    const y = mapY(point.value, layout)
    if (index === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  })
  const reversedLower = lower.slice().reverse()
  reversedLower.forEach((point) => {
    ctx.lineTo(mapX(point.month, layout), mapY(point.value, layout))
  })
  ctx.closePath()
  ctx.fillStyle = BAND_FILL
  ctx.fill()
  ctx.restore()
}

function drawGrid(ctx: CanvasRenderingContext2D, layout: ChartLayout, model: GrowthChartModel): void {
  ctx.save()
  ctx.strokeStyle = GRID_COLOR
  ctx.lineWidth = 1
  model.yTicks.forEach((value) => {
    const y = mapY(value, layout)
    ctx.beginPath()
    ctx.moveTo(layout.plotLeft, y)
    ctx.lineTo(layout.plotLeft + layout.plotWidth, y)
    ctx.stroke()
  })
  ctx.restore()
}

function drawAxes(
  ctx: CanvasRenderingContext2D,
  layout: ChartLayout,
  model: GrowthChartModel,
): void {
  ctx.save()
  ctx.fillStyle = AXIS_COLOR
  ctx.font = '10px sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  model.yTicks.forEach((value) => {
    ctx.fillText(String(value), layout.plotLeft - 6, mapY(value, layout))
  })

  ctx.fillStyle = LABEL_COLOR
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  model.xTicks.forEach((tick) => {
    ctx.fillText(
      tick.label,
      mapX(tick.month, layout),
      layout.plotTop + layout.plotHeight + 8,
    )
  })
  ctx.restore()
}

function drawUserPoints(
  ctx: CanvasRenderingContext2D,
  model: GrowthChartModel,
  layout: ChartLayout,
  accentColor: string,
): void {
  model.userPoints.forEach((point) => {
    const x = mapX(point.month, layout)
    const y = mapY(point.value, layout)
    const radius = point.isLatest ? 5 : 3.5

    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.lineWidth = point.isLatest ? 2.5 : 2
    ctx.strokeStyle = accentColor
    ctx.stroke()
    ctx.restore()

    if (point.isLatest) {
      const label = `${point.value} ${model.unit}`
      const sub = point.percentile !== null ? `P${Math.round(point.percentile)}` : ''
      ctx.save()
      ctx.font = 'bold 11px sans-serif'
      const textWidth = Math.max(ctx.measureText(label).width, sub ? 36 : 0)
      const boxW = textWidth + 16
      const boxH = sub ? 34 : 22
      const boxX = Math.min(
        Math.max(x - boxW / 2, layout.plotLeft),
        layout.plotLeft + layout.plotWidth - boxW,
      )
      const boxY = Math.max(layout.plotTop, y - boxH - 12)

      ctx.fillStyle = 'rgba(255,255,255,0.96)'
      ctx.shadowColor = 'rgba(37, 42, 52, 0.12)'
      ctx.shadowBlur = 8
      ctx.fillRect(boxX, boxY, boxW, boxH)
      ctx.shadowBlur = 0

      ctx.fillStyle = '#252b36'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(label, boxX + boxW / 2, boxY + 5)
      if (sub) {
        ctx.fillStyle = '#418dec'
        ctx.font = '10px sans-serif'
        ctx.fillText(sub, boxX + boxW / 2, boxY + 20)
      }
      ctx.restore()
    }
  })
}

export function drawGrowthChartOnContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  model: GrowthChartModel,
  accentColor: string,
): void {
  ctx.clearRect(0, 0, width, height)
  const layout = buildLayout(width, height, model)

  drawGrid(ctx, layout, model)

  if (model.normalBand) {
    fillBand(ctx, model.normalBand.upper, model.normalBand.lower, layout)
  }

  strokePolyline(ctx, model.medianLine, layout, {
    color: MEDIAN_COLOR,
    width: 1.5,
    dash: [4, 4],
  })

  strokePolyline(ctx, model.userLine, layout, {
    color: accentColor,
    width: 2.5,
  })

  drawUserPoints(ctx, model, layout, accentColor)
  drawAxes(ctx, layout, model)
}

/** 离屏画布尺寸（px），与 chartCanvasWrap 视觉区域对齐 */
export function getGrowthChartCanvasSizePx(): { width: number; height: number } {
  const { windowWidth } = Taro.getSystemInfoSync()
  const width = Math.max(280, Math.floor(windowWidth - 56))
  const height = Math.floor((340 * windowWidth) / 750)
  return { width, height }
}

interface GrowthChartCanvasHandle {
  canvas: HTMLCanvasElement
  cssWidth: number
  cssHeight: number
  dpr: number
}

function acquireGrowthChartCanvas(
  canvasId: string,
  cssWidth: number,
  cssHeight: number,
): Promise<GrowthChartCanvasHandle> {
  return new Promise((resolve, reject) => {
    Taro.createSelectorQuery()
      .select(`#${canvasId}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0]?.node as HTMLCanvasElement | undefined
        if (!canvas) {
          reject(new Error('生长曲线画布未就绪'))
          return
        }
        const dpr = Taro.getSystemInfoSync().pixelRatio || 2
        resolve({ canvas, cssWidth, cssHeight, dpr })
      })
  })
}

function paintGrowthChartOnCanvas(
  handle: GrowthChartCanvasHandle,
  model: GrowthChartModel,
  accentColor: string,
): void {
  const { canvas, cssWidth, cssHeight, dpr } = handle
  canvas.width = cssWidth * dpr
  canvas.height = cssHeight * dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('画布上下文不可用')
  }
  ctx.scale(dpr, dpr)
  drawGrowthChartOnContext(ctx, cssWidth, cssHeight, model, accentColor)
}

/** 在离屏 Canvas 上绘制（供导出图片，避免原生层悬浮） */
export async function renderGrowthChart(
  canvasId: string,
  model: GrowthChartModel,
  accentColor: string,
): Promise<void> {
  const size = getGrowthChartCanvasSizePx()
  const handle = await acquireGrowthChartCanvas(canvasId, size.width, size.height)
  paintGrowthChartOnCanvas(handle, model, accentColor)
}

/**
 * 绘制生长曲线并导出为临时图片路径，用于页面内 Image 展示（随 ScrollView 滚动、可被弹窗遮盖）。
 */
export async function exportGrowthChartImage(
  canvasId: string,
  model: GrowthChartModel,
  accentColor: string,
): Promise<string> {
  const size = getGrowthChartCanvasSizePx()
  const handle = await acquireGrowthChartCanvas(canvasId, size.width, size.height)
  paintGrowthChartOnCanvas(handle, model, accentColor)

  const { canvas, cssWidth, cssHeight, dpr } = handle
  return new Promise((resolve, reject) => {
    Taro.canvasToTempFilePath({
      canvas,
      x: 0,
      y: 0,
      width: cssWidth * dpr,
      height: cssHeight * dpr,
      destWidth: cssWidth * dpr,
      destHeight: cssHeight * dpr,
      fileType: 'png',
      success: (file) => resolve(file.tempFilePath),
      fail: (err) => reject(err),
    })
  })
}
