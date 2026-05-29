/**
 * 今日育儿简报海报：Canvas 2d 绘制，视觉与预览页 DailyBriefingSheet 对齐。
 */
import Taro from '@tarojs/taro'
import type { BornBornHomeDashboard } from '../../../api/home'
import { mediaUrl } from '../../../utils/media-url'
import { HOME_ASSETS } from '../constants'
import { resolveTodayActionIcon } from './home-ui'

const CANVAS_ID = 'homeBriefingCanvas'
const W = 375
const PAD = 24
const CARD_W = W - PAD * 2
const CARD_RADIUS = 14
const CONTENT_X = PAD + 16
const INNER_W = CARD_W - 32
const HEADER_STRIP_H = 44
/** 顶栏色带与标题区之间的留白（px） */
const SECTION_GAP_AFTER_HEADER = 35
/** 标题与分隔线、正文之间的留白 */
const SECTION_DIVIDER_GAP = 40
const SECTION_BODY_GAP = 0
const CARD_PAD_BOTTOM = 14

/** 行首不应单独出现的标点 */
const ORPHAN_PUNCT = /^[，。、；：？！）】》」'"…,.!?;:)\]}>]+/

function splitWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  if (!text.trim()) {
    return []
  }

  const chars = text.split('')
  const rawLines: string[] = []
  let line = ''

  for (const ch of chars) {
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line) {
      rawLines.push(line)
      line = ch
    } else {
      line = test
    }
  }
  if (line) {
    rawLines.push(line)
  }

  // 标点不应单独成行：合并到上一行
  const lines: string[] = []
  for (const current of rawLines) {
    if (lines.length > 0 && ORPHAN_PUNCT.test(current)) {
      lines[lines.length - 1] += current
      continue
    }
    lines.push(current)
  }

  while (
    lines.length > 1 &&
    lines[lines.length - 1].length <= 2 &&
    ORPHAN_PUNCT.test(lines[lines.length - 1])
  ) {
    lines[lines.length - 2] += lines.pop() ?? ''
  }

  return lines
}

function textAscent(ctx: CanvasRenderingContext2D): number {
  const metrics = ctx.measureText('国')
  if (metrics.actualBoundingBoxAscent > 0) {
    return metrics.actualBoundingBoxAscent
  }
  const sizeMatch = ctx.font.match(/(\d+)px/)
  const fontSize = sizeMatch ? Number(sizeMatch[1]) : 15
  return fontSize * 0.86
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
): number {
  if (lines.length === 0) {
    return y
  }
  let baselineY = y + textAscent(ctx)
  lines.forEach((line) => {
    ctx.fillText(line, x, baselineY)
    baselineY += lineHeight
  })
  return y + lines.length * lineHeight
}

function countLinesHeight(lineCount: number, lineHeight: number, gap = 0): number {
  if (lineCount <= 0) {
    return 0
  }
  return lineCount * lineHeight + gap
}

const COLORS = {
  bgTop: '#fff4f7',
  bgBottom: '#ffffff',
  glowPink: 'rgba(255, 143, 163, 0.28)',
  glowGold: 'rgba(255, 206, 158, 0.24)',
  title: '#202334',
  kicker: '#f08aa0',
  accent: '#e66d82',
  body: '#5a5b6c',
  label: '#8a8b9c',
  cardBg: '#ffffff',
  cardShadow: 'rgba(214, 147, 162, 0.14)',
  quoteBg: '#fff5f8',
  footer: '#9a9bab',
  milestoneAccent: ['#ff9db0', '#ff6b8a'],
  gameAccent: ['#7eb8e8', '#5b9ac6'],
  actionAccent: ['#b8a0e8', '#8a72bd'],
  milestoneIconBg: 'rgba(255, 157, 176, 0.22)',
  gameIconBg: 'rgba(91, 154, 198, 0.18)',
  actionIconBg: 'rgba(138, 114, 189, 0.18)',
  tagBg: 'rgba(255, 157, 176, 0.16)',
  milestoneHeaderBg: 'rgba(255, 157, 176, 0.14)',
  gameHeaderBg: 'rgba(91, 154, 198, 0.12)',
} as const

interface PosterImages {
  milestone?: CanvasImageSource
  game?: CanvasImageSource
  quoteBg?: CanvasImageSource
  actionIcons: CanvasImageSource[]
}

function todayLabel(): string {
  const date = new Date()
  const weekNames = ['日', '一', '二', '三', '四', '五', '六']
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · 周${weekNames[date.getDay()]}`
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string | CanvasGradient,
): void {
  roundRectPath(ctx, x, y, width, height, radius)
  ctx.fillStyle = fill
  ctx.fill()
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  stroke: string,
  lineWidth = 1,
): void {
  roundRectPath(ctx, x, y, width, height, radius)
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

function loadCanvasImage(
  canvas: HTMLCanvasElement,
  src: string,
): Promise<CanvasImageSource | undefined> {
  return new Promise((resolve) => {
    const image = canvas.createImage()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(undefined)
    image.src = mediaUrl(src) || src
  })
}

async function loadPosterImages(
  canvas: HTMLCanvasElement,
  dashboard: BornHomeDashboard,
): Promise<PosterImages> {
  const actionUrls = dashboard.todayActions
    .slice(0, 3)
    .map((action) => resolveTodayActionIcon(action.type))
  const [milestone, game, quoteBg, ...actionIcons] = await Promise.all([
    loadCanvasImage(canvas, HOME_ASSETS.milestone),
    loadCanvasImage(canvas, HOME_ASSETS.game),
    loadCanvasImage(canvas, HOME_ASSETS.quoteBg),
    ...actionUrls.map((url) => loadCanvasImage(canvas, url)),
  ])
  return {
    milestone,
    game,
    quoteBg,
    actionIcons: actionIcons.filter(Boolean) as CanvasImageSource[],
  }
}

interface SectionSpec {
  label: string
  title?: string
  body: string[]
  accent: readonly [string, string]
  iconBg: string
  headerBg: string
  tag?: string
}

interface SectionLayout {
  titleLines: string[]
  bodyLineGroups: string[][]
  cardHeight: number
}

function layoutSectionCard(
  ctx: CanvasRenderingContext2D,
  spec: SectionSpec,
): SectionLayout {
  ctx.font = 'bold 15px sans-serif'
  const titleLines = spec.title ? splitWrappedLines(ctx, spec.title, INNER_W) : []

  ctx.font = '13px sans-serif'
  const bodyLineGroups = spec.body.map((paragraph) =>
    splitWrappedLines(ctx, paragraph.trim(), INNER_W),
  )

  const TITLE_LH = 22
  const BODY_LH = 22
  let cardHeight = HEADER_STRIP_H + SECTION_GAP_AFTER_HEADER
  cardHeight += countLinesHeight(titleLines.length, TITLE_LH, 0)
  cardHeight += titleLines.length > 0 ? SECTION_DIVIDER_GAP : 0
  bodyLineGroups.forEach((lines) => {
    cardHeight += countLinesHeight(lines.length, BODY_LH, SECTION_BODY_GAP)
  })
  if (spec.tag) {
    cardHeight += 30
  }
  cardHeight += CARD_PAD_BOTTOM

  return {
    titleLines,
    bodyLineGroups,
    cardHeight,
  }
}

function measureSectionHeight(
  ctx: CanvasRenderingContext2D,
  spec: SectionSpec,
): number {
  return layoutSectionCard(ctx, spec).cardHeight + 11
}

function measurePosterHeight(
  ctx: CanvasRenderingContext2D,
  dashboard: BornHomeDashboard,
): number {
  const sections: SectionSpec[] = [
    {
      label: '发育里程碑',
      title: dashboard.milestoneCard.title,
      body: [dashboard.milestoneCard.content],
      accent: COLORS.milestoneAccent,
      iconBg: COLORS.milestoneIconBg,
      headerBg: COLORS.milestoneHeaderBg,
      tag: dashboard.milestoneCard.achieved ? '本周已记录 ✓' : undefined,
    },
    {
      label: '亲子游戏',
      title: '本周的亲子时光',
      body: [dashboard.gameCard.description],
      accent: COLORS.gameAccent,
      iconBg: COLORS.gameIconBg,
      headerBg: COLORS.gameHeaderBg,
    },
  ]

  let height = 138
  sections.forEach((spec) => {
    height += measureSectionHeight(ctx, spec)
  })

  const actions = dashboard.todayActions.slice(0, 3)
  if (actions.length > 0) {
    height += 16 + 28 + 8
    height += actions.length * 52
    height += 16 + 11
  }

  ctx.font = '15px sans-serif'
  const quoteLines = splitWrappedLines(ctx, dashboard.quote.text, INNER_W - 8)
  height += 24 + 20 + quoteLines.length * 24 + 24 + 11

  return height + 48
}

function drawBackground(ctx: CanvasRenderingContext2D, height: number): void {
  const gradient = ctx.createLinearGradient(0, 0, W, height)
  gradient.addColorStop(0, COLORS.bgTop)
  gradient.addColorStop(0.45, '#fff9fb')
  gradient.addColorStop(1, COLORS.bgBottom)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, W, height)

  ctx.fillStyle = COLORS.glowPink
  ctx.beginPath()
  ctx.ellipse(-20, 90, 110, 90, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = COLORS.glowGold
  ctx.beginPath()
  ctx.ellipse(W + 30, 220, 120, 100, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawHero(ctx: CanvasRenderingContext2D, dashboard: BornHomeDashboard): number {
  const dateText = todayLabel()
  ctx.font = '12px sans-serif'
  const badgeW = ctx.measureText(dateText).width + 24
  fillRoundRect(ctx, W - PAD - badgeW, 22, badgeW, 26, 13, 'rgba(255,255,255,0.94)')
  strokeRoundRect(ctx, W - PAD - badgeW, 22, badgeW, 26, 13, 'rgba(230,109,130,0.18)')
  ctx.fillStyle = COLORS.accent
  ctx.font = 'bold 12px sans-serif'
  ctx.fillText(dateText, W - PAD - badgeW + 12, 40)

  ctx.fillStyle = COLORS.kicker
  ctx.font = 'bold 11px sans-serif'
  ctx.fillText('DAILY BRIEF', PAD, 42)

  ctx.fillStyle = COLORS.title
  ctx.font = 'bold 30px sans-serif'
  ctx.fillText('今日育儿简报', PAD, 78)

  const chipText = `${dashboard.baby.name}  ${dashboard.baby.ageLabel}`
  ctx.font = 'bold 13px sans-serif'
  const chipW = ctx.measureText(chipText).width + 28
  fillRoundRect(ctx, PAD, 92, chipW, 32, 16, 'rgba(255,255,255,0.96)')
  strokeRoundRect(ctx, PAD, 92, chipW, 32, 16, 'rgba(255,157,176,0.28)')
  ctx.fillStyle = COLORS.title
  ctx.fillText(dashboard.baby.name, PAD + 14, 113)
  const nameW = ctx.measureText(dashboard.baby.name).width
  ctx.fillStyle = COLORS.accent
  ctx.fillText(dashboard.baby.ageLabel, PAD + 14 + nameW + 10, 113)

  return 138
}

function drawAccentBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  colors: readonly [string, string],
  radius: number,
): void {
  ctx.save()
  roundRectPath(ctx, x, y, 4, height, 2)
  ctx.clip()
  const gradient = ctx.createLinearGradient(x, y, x, y + height)
  gradient.addColorStop(0, colors[0])
  gradient.addColorStop(1, colors[1])
  ctx.fillStyle = gradient
  ctx.fillRect(x, y, 4, height)
  ctx.restore()
}

function drawSectionDivider(
  ctx: CanvasRenderingContext2D,
  y: number,
  accent: readonly [string, string],
): void {
  const gradient = ctx.createLinearGradient(CONTENT_X, y, CONTENT_X + INNER_W, y)
  gradient.addColorStop(0, accent[0])
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.strokeStyle = gradient
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(CONTENT_X, y)
  ctx.lineTo(CONTENT_X + INNER_W, y)
  ctx.stroke()
}

function drawSectionCard(
  ctx: CanvasRenderingContext2D,
  y: number,
  spec: SectionSpec,
  icon?: CanvasImageSource,
): number {
  const layout = layoutSectionCard(ctx, spec)
  const cardH = layout.cardHeight

  fillRoundRect(ctx, PAD + 1, y + 2, CARD_W, cardH, CARD_RADIUS, COLORS.cardShadow)
  fillRoundRect(ctx, PAD, y, CARD_W, cardH, CARD_RADIUS, COLORS.cardBg)
  strokeRoundRect(ctx, PAD, y, CARD_W, cardH, CARD_RADIUS, 'rgba(255,240,244,0.95)')

  drawAccentBar(ctx, PAD, y, cardH, spec.accent, CARD_RADIUS)

  // 顶栏色带：图标 + 分区标签
  ctx.save()
  roundRectPath(ctx, PAD + 4, y, CARD_W - 4, HEADER_STRIP_H + CARD_RADIUS, CARD_RADIUS)
  ctx.clip()
  fillRoundRect(
    ctx,
    PAD + 4,
    y,
    CARD_W - 4,
    HEADER_STRIP_H + CARD_RADIUS,
    0,
    spec.headerBg,
  )
  ctx.restore()

  const headerY = y + 8
  fillRoundRect(ctx, CONTENT_X, headerY, 30, 30, 10, spec.iconBg)
  if (icon) {
    ctx.drawImage(icon, CONTENT_X + 6, headerY + 6, 18, 18)
  }
  ctx.fillStyle = COLORS.label
  ctx.font = 'bold 12px sans-serif'
  ctx.fillText(spec.label, CONTENT_X + 40, headerY + 20)

  let cursorY = y + HEADER_STRIP_H + SECTION_GAP_AFTER_HEADER

  if (layout.titleLines.length > 0) {
    ctx.fillStyle = COLORS.title
    ctx.font = 'bold 15px sans-serif'
    cursorY = drawLines(ctx, layout.titleLines, CONTENT_X, cursorY, 22)
    drawSectionDivider(ctx, cursorY + 10, spec.accent)
    cursorY += SECTION_DIVIDER_GAP
  }

  ctx.fillStyle = COLORS.body
  ctx.font = '13px sans-serif'
  layout.bodyLineGroups.forEach((lines) => {
    if (lines.length === 0) {
      return
    }
    cursorY = drawLines(ctx, lines, CONTENT_X, cursorY, 22)
    cursorY += SECTION_BODY_GAP
  })

  if (spec.tag) {
    cursorY += 4
    ctx.font = 'bold 11px sans-serif'
    const tagW = ctx.measureText(spec.tag).width + 20
    fillRoundRect(ctx, CONTENT_X, cursorY - 8, tagW, 24, 12, COLORS.tagBg)
    ctx.fillStyle = COLORS.accent
    ctx.fillText(spec.tag, CONTENT_X + 10, cursorY + 8)
  }

  return y + cardH + 11
}

function drawActionsCard(
  ctx: CanvasRenderingContext2D,
  y: number,
  dashboard: BornHomeDashboard,
  images: PosterImages,
): number {
  const actions = dashboard.todayActions.slice(0, 3)
  const cardH = 16 + 28 + 8 + actions.length * 52 + 16
  fillRoundRect(ctx, PAD + 1, y + 2, CARD_W, cardH, CARD_RADIUS, COLORS.cardShadow)
  fillRoundRect(ctx, PAD, y, CARD_W, cardH, CARD_RADIUS, COLORS.cardBg)
  strokeRoundRect(ctx, PAD, y, CARD_W, cardH, CARD_RADIUS, 'rgba(255,255,255,0.95)')
  drawAccentBar(ctx, PAD, y, cardH, COLORS.actionAccent, CARD_RADIUS)

  const contentX = PAD + 18
  let cursorY = y + 18
  fillRoundRect(ctx, contentX, cursorY, 28, 28, 9, COLORS.actionIconBg)
  ctx.fillStyle = COLORS.accent
  ctx.font = '16px sans-serif'
  ctx.fillText('☀', contentX + 8, cursorY + 19)
  ctx.fillStyle = COLORS.label
  ctx.font = 'bold 11px sans-serif'
  ctx.fillText('今日行动', contentX + 38, cursorY + 18)
  cursorY += 40

  actions.forEach((action, index) => {
    const icon = images.actionIcons[index]
    if (icon) {
      ctx.drawImage(icon, contentX, cursorY + 2, 20, 20)
    }
    ctx.fillStyle = COLORS.title
    ctx.font = 'bold 13px sans-serif'
    ctx.fillText(action.text, contentX + 30, cursorY + 14)
    ctx.fillStyle = COLORS.actionAccent[1]
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText(action.actionText, contentX + 30, cursorY + 30)
    cursorY += 52
  })

  return y + cardH + 11
}

function drawQuoteCard(
  ctx: CanvasRenderingContext2D,
  y: number,
  quote: string,
  quoteBg?: CanvasImageSource,
): number {
  ctx.font = '15px sans-serif'
  const quoteLines = splitWrappedLines(ctx, quote, INNER_W - 8)
  const cardH = 24 + 20 + quoteLines.length * 24 + 24

  fillRoundRect(ctx, PAD + 1, y + 2, CARD_W, cardH, CARD_RADIUS, COLORS.cardShadow)
  fillRoundRect(ctx, PAD, y, CARD_W, cardH, CARD_RADIUS, COLORS.quoteBg)
  if (quoteBg) {
    ctx.save()
    roundRectPath(ctx, PAD, y, CARD_W, cardH, CARD_RADIUS)
    ctx.clip()
    ctx.globalAlpha = 0.35
    ctx.drawImage(quoteBg, PAD, y, CARD_W, cardH)
    ctx.restore()
  }

  const contentX = PAD + 18
  ctx.fillStyle = COLORS.accent
  ctx.font = 'bold 12px sans-serif'
  ctx.fillText('给父母的一句话', contentX, y + 28)
  ctx.fillStyle = COLORS.body
  ctx.font = '15px sans-serif'
  drawLines(ctx, quoteLines, contentX, y + 50, 24)

  return y + cardH + 11
}

function drawFooter(ctx: CanvasRenderingContext2D, height: number): void {
  ctx.fillStyle = COLORS.footer
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('小周育儿 · 本工具仅提供健康科普信息，不构成医疗建议或诊断。', W / 2, height - 22)
  ctx.textAlign = 'left'
}

function drawPoster(
  ctx: CanvasRenderingContext2D,
  dashboard: BornHomeDashboard,
  height: number,
  images: PosterImages,
): void {
  drawBackground(ctx, height)
  let y = drawHero(ctx, dashboard)

  y = drawSectionCard(
    ctx,
    y,
    {
      label: '发育里程碑',
      title: dashboard.milestoneCard.title,
      body: [dashboard.milestoneCard.content],
      accent: COLORS.milestoneAccent,
      iconBg: COLORS.milestoneIconBg,
      headerBg: COLORS.milestoneHeaderBg,
      tag: dashboard.milestoneCard.achieved ? '本周已记录 ✓' : undefined,
    },
    images.milestone,
  )

  y = drawSectionCard(
    ctx,
    y,
    {
      label: '亲子游戏',
      title: '本周的亲子时光',
      body: [dashboard.gameCard.description],
      accent: COLORS.gameAccent,
      iconBg: COLORS.gameIconBg,
      headerBg: COLORS.gameHeaderBg,
    },
    images.game,
  )

  if (dashboard.todayActions.length > 0) {
    y = drawActionsCard(ctx, y, dashboard, images)
  }

  drawQuoteCard(ctx, y, dashboard.quote.text, images.quoteBg)
  drawFooter(ctx, height)
}

export function getBriefingCanvasId(): string {
  return CANVAS_ID
}

export async function renderBriefingPoster(dashboard: BornHomeDashboard): Promise<string> {
  const dpr = Taro.getSystemInfoSync().pixelRatio || 2

  return new Promise((resolve, reject) => {
    Taro.createSelectorQuery()
      .select(`#${CANVAS_ID}`)
      .fields({ node: true, size: true })
      .exec(async (res) => {
        const canvas = res[0]?.node as HTMLCanvasElement | undefined
        if (!canvas) {
          reject(new Error('画布初始化失败'))
          return
        }

        // 先用临时高度测量内容，再按实际高度重设画布（小程序无 document）
        canvas.width = W * dpr
        canvas.height = 100 * dpr
        let ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('画布上下文不可用'))
          return
        }
        ctx.scale(dpr, dpr)
        const posterHeight = measurePosterHeight(ctx, dashboard)

        canvas.height = posterHeight * dpr
        ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('画布上下文不可用'))
          return
        }
        ctx.scale(dpr, dpr)

        const images = await loadPosterImages(canvas, dashboard)
        drawPoster(ctx, dashboard, posterHeight, images)

        Taro.canvasToTempFilePath({
          canvas,
          x: 0,
          y: 0,
          width: W * dpr,
          height: posterHeight * dpr,
          destWidth: W * dpr,
          destHeight: posterHeight * dpr,
          fileType: 'png',
          success: (file) => resolve(file.tempFilePath),
          fail: (err) => reject(err),
        })
      })
  })
}

export async function saveBriefingImage(tempFilePath: string): Promise<void> {
  try {
    await Taro.saveImageToPhotosAlbum({ filePath: tempFilePath })
    void Taro.showToast({ title: '已保存到相册', icon: 'success' })
  } catch {
    const setting = await Taro.getSetting()
    if (!setting.authSetting['scope.writePhotosAlbum']) {
      const modal = await Taro.showModal({
        title: '需要相册权限',
        content: '保存简报图片需要访问相册，请在设置中开启',
        confirmText: '去设置',
      })
      if (modal.confirm) {
        await Taro.openSetting()
      }
      return
    }
    void Taro.showToast({ title: '保存失败', icon: 'none' })
  }
}

export async function shareBriefingImage(tempFilePath: string): Promise<void> {
  try {
    await Taro.showShareImageMenu({ path: tempFilePath })
  } catch {
    void Taro.showToast({ title: '当前环境暂不支持分享', icon: 'none' })
  }
}
