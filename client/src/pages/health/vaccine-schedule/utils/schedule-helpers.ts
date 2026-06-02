/**
 * 健康日程列表筛选、分组与展示文案
 */
import type {
  HealthScheduleDefinitionView,
  HealthScheduleItemView,
} from '../../../../api/health-schedule'
import type { ScheduleMonthGroup, ScheduleScopeTab, ScheduleStatusFilter } from '../types'

/** 标准库条目分类标签（优先 scheduleType，再按疫苗属性） */
export function getDefinitionCategoryLabel(def: HealthScheduleDefinitionView): string {
  if (def.scheduleType === 'checkup') {
    return '儿保'
  }
  if (def.vaccineClass === 'national_class1') {
    return '一类疫苗'
  }
  if (def.vaccineClass === 'class2') {
    return '二类疫苗'
  }
  return '疫苗'
}

export function todayYmd(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = `${now.getMonth() + 1}`.padStart(2, '0')
  const d = `${now.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isScheduleOverdue(item: HealthScheduleItemView): boolean {
  if (item.status === 'completed' || item.status === 'skipped') {
    return false
  }
  return item.plannedDate < todayYmd()
}

export function statusDisplayLabel(item: HealthScheduleItemView): string {
  if (isScheduleOverdue(item)) {
    return '已逾期'
  }
  if (item.status === 'completed') {
    return '已完成'
  }
  if (item.status === 'postponed') {
    return '已推迟'
  }
  if (item.status === 'skipped') {
    return '已跳过'
  }
  return '待完成'
}

export function filterScheduleItems(
  items: HealthScheduleItemView[],
  scope: ScheduleScopeTab,
  statusFilter: ScheduleStatusFilter,
): HealthScheduleItemView[] {
  return items.filter((item) => {
    if (scope !== 'all' && item.scheduleType !== scope) {
      return false
    }
    if (statusFilter === 'all') {
      return true
    }
    if (statusFilter === 'overdue') {
      return isScheduleOverdue(item)
    }
    if (statusFilter === 'pending') {
      return item.status === 'pending' || item.status === 'postponed'
    }
    return item.status === statusFilter
  })
}

export function groupItemsByMonth(
  items: HealthScheduleItemView[],
): ScheduleMonthGroup[] {
  const map = new Map<string, HealthScheduleItemView[]>()
  for (const item of items) {
    const monthKey = item.plannedDate.slice(0, 7)
    const bucket = map.get(monthKey) ?? []
    bucket.push(item)
    map.set(monthKey, bucket)
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, groupItems]) => ({
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      items: groupItems.sort((a, b) => a.plannedDate.localeCompare(b.plannedDate)),
    }))
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-')
  return `${year}年${Number(month)}月`
}

export function formatNextItemTitle(item: HealthScheduleItemView): string {
  const dose = item.doseLabel ? ` ${item.doseLabel}` : ''
  const prefix = item.scheduleType === 'checkup' ? '儿保：' : '下一针：'
  return `${prefix}${item.title}${dose}`
}
