/**
 * AI 历史记录时间分组工具。
 */
import type { AiSessionListItem } from '../../../api/ai'
import { resolveSessionUpdatedAt } from '../../../utils/ai-session-time'

export interface AiHistoryGroup {
  key: 'today' | 'yesterday' | 'earlier'
  label: string
  items: AiSessionListItem[]
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

export function groupAiSessionsByDate(
  items: AiSessionListItem[],
  now = new Date(),
): AiHistoryGroup[] {
  const todayStart = startOfDay(now)
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000
  const groups: AiHistoryGroup[] = [
    { key: 'today', label: '今天', items: [] },
    { key: 'yesterday', label: '昨天', items: [] },
    { key: 'earlier', label: '更早', items: [] },
  ]

  items.forEach((item) => {
    const ts = resolveSessionUpdatedAt(item)?.getTime() ?? Number.NaN
    if (!Number.isFinite(ts)) {
      groups[2].items.push(item)
      return
    }
    if (ts >= todayStart) {
      groups[0].items.push(item)
      return
    }
    if (ts >= yesterdayStart) {
      groups[1].items.push(item)
      return
    }
    groups[2].items.push(item)
  })

  return groups.filter((group) => group.items.length > 0)
}
