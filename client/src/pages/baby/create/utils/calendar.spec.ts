import { describe, expect, it } from 'vitest'
import { getCalendarCells, toYmd } from './calendar'

describe('toYmd', () => {
  it('formats local date', () => {
    expect(toYmd(new Date(2026, 4, 20))).toBe('2026-05-20')
  })
})

describe('getCalendarCells', () => {
  it('returns 42 cells', () => {
    const cells = getCalendarCells(new Date(2026, 4, 1))
    expect(cells).toHaveLength(42)
  })

  it('marks in-month days', () => {
    const cells = getCalendarCells(new Date(2026, 4, 1))
    const inMonth = cells.filter((c) => c.inCurrentMonth)
    expect(inMonth.length).toBeGreaterThan(27)
    expect(inMonth.some((c) => c.ymd === '2026-05-20')).toBe(true)
  })
})
