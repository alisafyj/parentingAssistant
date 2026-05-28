/**
 * 辅食模块展示文案与日期格式化。
 */
import type { SolidFoodReaction, SolidFoodTrialSafetyStatus } from '../../../../api/nutrition'

const REACTION_LABELS: Record<SolidFoodReaction, string> = {
  none: '无异常',
  refuse: '拒食',
  rash: '皮疹',
  vomit: '呕吐',
  diarrhea: '腹泻',
  other: '其他异常',
}

const REACTION_EMOJI: Record<SolidFoodReaction, string> = {
  none: '🙂',
  refuse: '😐',
  rash: '😟',
  vomit: '🤢',
  diarrhea: '🌀',
  other: '⚠️',
}

const SAFETY_LABELS: Record<SolidFoodTrialSafetyStatus, string> = {
  safe: '安全',
  observing: '观察中',
  paused: '已暂停',
}

/** 宝宝反应中文标签 */
export function reactionLabel(reaction: SolidFoodReaction | null | undefined): string {
  if (!reaction) {
    return '未记录'
  }
  return REACTION_LABELS[reaction] ?? '未记录'
}

/** 反应对应 emoji */
export function reactionEmoji(reaction: SolidFoodReaction | null | undefined): string {
  if (!reaction) {
    return '·'
  }
  return REACTION_EMOJI[reaction]
}

/** 安全状态中文 */
export function safetyStatusLabel(status: SolidFoodTrialSafetyStatus): string {
  return SAFETY_LABELS[status]
}

/** ISO 时间格式化为 M/D */
export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) {
    return '--'
  }
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return '--'
  }
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/** ISO 时间格式化为 M/D HH:mm */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return '--'
  }
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return '--'
  }
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${date.getMonth() + 1}/${date.getDate()} ${hours}:${minutes}`
}

/** 首次 · 最近 日期对 */
export function formatFirstLastRange(firstAt: string, lastAt: string): string {
  return `${formatShortDate(firstAt)} 首次 · ${formatShortDate(lastAt)} 最近`
}

/** 格式化为 YYYY-MM-DD */
export function formatYmd(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** 补录日期选择范围与默认值 */
export function getRetroactiveDateDefaults(): {
  minDate: string
  maxDate: string
  defaultDate: string
  defaultTime: string
} {
  const now = new Date()
  const maxDate = formatYmd(now)
  const min = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  min.setDate(min.getDate() - 30)
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  yesterday.setDate(yesterday.getDate() - 1)
  const defaultDate = formatYmd(yesterday)
  const defaultTime = '12:00'
  return {
    minDate: formatYmd(min),
    maxDate,
    defaultDate,
    defaultTime,
  }
}

/** 合并日期与时间字符串为 ISO */
export function combineDateTimeToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00`).toISOString()
}

/** 婴儿辅食勺约 7g（用于将「勺」文案换算为克，仅作输入提示） */
const GRAMS_PER_BABY_SPOON = 7

/**
 * 从 firstTryAmount 解析建议克数（输入框统一用克，不展示勺数占位）。
 * 支持：`15g`、`1-2 小勺`、`1-2 勺` 等。
 */
export function parseGramsFromFirstTryAmount(value?: string | null): string {
  if (!value?.trim()) {
    return ''
  }
  const trimmed = value.trim()
  const gramMatch = trimmed.match(/(\d+)\s*g/i)
  if (gramMatch) {
    return gramMatch[1]
  }
  const spoonRange = trimmed.match(/(\d+)\s*[-~至]\s*(\d+)\s*(?:小)?勺/)
  if (spoonRange) {
    const low = Number(spoonRange[1])
    const high = Number(spoonRange[2])
    const grams = Math.round(((low + high) / 2) * GRAMS_PER_BABY_SPOON)
    return grams > 0 ? String(grams) : ''
  }
  const singleSpoon = trimmed.match(/(\d+)\s*(?:小)?勺/)
  if (singleSpoon) {
    const grams = Math.round(Number(singleSpoon[1]) * GRAMS_PER_BABY_SPOON)
    return grams > 0 ? String(grams) : ''
  }
  if (!trimmed.includes('勺')) {
    const digits = trimmed.match(/(\d+)/)
    if (digits) {
      return digits[1]
    }
  }
  return ''
}

/** 克数输入框占位文案（统一为克） */
export function formatGramInputPlaceholder(
  firstTryAmount?: string | null,
  fallbackGrams = 15,
): string {
  const grams = parseGramsFromFirstTryAmount(firstTryAmount)
  return grams ? `如 ${grams}` : `如 ${fallbackGrams}`
}

/** 若有勺数原文，生成辅助说明（展示在输入框下方，可选） */
export function formatSpoonEquivalentHint(firstTryAmount?: string | null): string | null {
  if (!firstTryAmount?.includes('勺')) {
    return null
  }
  const grams = parseGramsFromFirstTryAmount(firstTryAmount)
  if (!grams) {
    return null
  }
  return `约 ${firstTryAmount.trim()}，折合约 ${grams} 克`
}
