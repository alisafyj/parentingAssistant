/**
 * 创建宝宝页日历纯函数
 */
import type { CalendarCell } from '../types'

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function getMonthLabel(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}

export function monthsBetween(date: Date, diff: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + diff, 1)
}

/** 6 行 × 7 列月历格 */
export function getCalendarCells(monthDate: Date): CalendarCell[] {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const first = new Date(year, month, 1)
  const firstWeekday = first.getDay()
  const gridStart = addDays(first, -firstWeekday)

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index)
    const ymd = toYmd(date)
    return {
      key: ymd,
      day: date.getDate(),
      date,
      ymd,
      inCurrentMonth: date.getMonth() === month,
    }
  })
}
