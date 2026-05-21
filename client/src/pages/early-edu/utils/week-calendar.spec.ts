import { describe, expect, it } from 'vitest'
import { buildWeekCalendarDays, toYmd } from './week-calendar'

describe('week-calendar', () => {
  it('生成 7 天且含中文星期', () => {
    const days = buildWeekCalendarDays('2026-05-21')
    expect(days).toHaveLength(7)
    expect(days.some((day) => day.weekdayLabel.startsWith('周'))).toBe(true)
  })

  it('选中日期标记为 active', () => {
    const days = buildWeekCalendarDays('2026-05-21')
    const selected = days.find((day) => day.ymd === '2026-05-21')
    expect(selected?.active).toBe(true)
  })

  it('toYmd 格式正确', () => {
    expect(toYmd(new Date('2026-05-21T12:00:00'))).toBe('2026-05-21')
  })
})
