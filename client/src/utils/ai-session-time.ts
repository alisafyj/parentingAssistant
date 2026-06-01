/**
 * AI 会话列表时间解析与展示（兼容多种字段名与 iOS 日期格式）。
 */
import type { AiSessionListItem } from '../api/ai'

export type RawAiSessionListItem = AiSessionListItem & {
  updated_at?: string | number | null
  lastMessageAt?: string | number | null
  last_message_at?: string | number | null
  createdAt?: string | number | null
  created_at?: string | number | null
}

/** 将接口可能返回的多种时间值解析为 Date，失败返回 null */
export function parseSessionTimestamp(value: unknown): Date | null {
  if (value == null || value === '') {
    return null
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
  }

  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  // 微信小程序 iOS 对 "yyyy-MM-dd HH:mm:ss" 解析不稳定，转为 ISO 形态
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed

  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

/** 从列表项中解析用于展示/分组的更新时间 */
export function resolveSessionUpdatedAt(item: RawAiSessionListItem): Date | null {
  const candidates: unknown[] = [
    item.updatedAt,
    item.updated_at,
    item.lastMessageAt,
    item.last_message_at,
    item.createdAt,
    item.created_at,
  ]

  for (const candidate of candidates) {
    const date = parseSessionTimestamp(candidate)
    if (date) {
      return date
    }
  }

  return null
}

/** 历史列表右侧时间：今天仅 HH:mm，否则 MM-DD HH:mm */
export function formatAiSessionTime(
  item: RawAiSessionListItem,
  now = new Date(),
): string {
  const date = resolveSessionUpdatedAt(item)
  if (!date) {
    return '--'
  }

  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')

  if (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  ) {
    return `${hour}:${minute}`
  }

  return `${month}-${day} ${hour}:${minute}`
}

/** 归一化列表项，保证 updatedAt 为可解析的 ISO 字符串 */
export function normalizeAiSessionListItem(
  raw: RawAiSessionListItem,
): AiSessionListItem {
  const date = resolveSessionUpdatedAt(raw)
  return {
    id: raw.id,
    title: raw.title,
    summary: raw.summary,
    updatedAt: date ? date.toISOString() : '',
  }
}
