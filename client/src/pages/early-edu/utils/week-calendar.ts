/**
 * 我的计划：本周日历条日期计算（纯函数，便于单测）。
 */
export interface WeekCalendarDay {
  /** yyyy-MM-dd */
  ymd: string
  /** 展示用，如「周一」 */
  weekdayLabel: string
  day: number
  active: boolean
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${String(value)}`
}

export function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** 以周一为一周起点，生成 7 天日历数据。 */
export function buildWeekCalendarDays(selectedYmd: string): WeekCalendarDay[] {
  const baseDate = new Date(`${selectedYmd}T00:00:00`)
  const weekday = baseDate.getDay()
  const diff = weekday === 0 ? -6 : 1 - weekday
  const monday = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + diff,
  )

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    const ymd = toYmd(date)
    return {
      ymd,
      weekdayLabel: WEEKDAY_LABELS[date.getDay()],
      day: date.getDate(),
      active: ymd === selectedYmd,
    }
  })
}
