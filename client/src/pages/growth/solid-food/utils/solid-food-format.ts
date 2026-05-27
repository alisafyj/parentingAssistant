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
  return REACTION_LABELS[reaction]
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
