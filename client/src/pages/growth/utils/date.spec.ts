import { describe, expect, it } from 'vitest'
import {
  combineLocalDateTime,
  formatHours,
  numberOrUndefined,
  pad2,
  toHm,
  toYmd,
} from './date'

describe('growth date utils', () => {
  it('pad2 补零', () => {
    expect(pad2(3)).toBe('03')
    expect(pad2(12)).toBe('12')
  })

  it('toYmd / toHm 格式化', () => {
    const d = new Date(2026, 4, 20, 9, 5, 0)
    expect(toYmd(d)).toBe('2026-05-20')
    expect(toHm(d)).toBe('09:05')
  })

  it('combineLocalDateTime 生成 ISO', () => {
    const iso = combineLocalDateTime('2026-05-20', '09:30')
    expect(new Date(iso).getHours()).toBe(9)
    expect(new Date(iso).getMinutes()).toBe(30)
  })

  it('numberOrUndefined 过滤非法输入', () => {
    expect(numberOrUndefined('')).toBeUndefined()
    expect(numberOrUndefined('abc')).toBeUndefined()
    expect(numberOrUndefined('6.5')).toBe(6.5)
  })

  it('formatHours 去掉末尾 .0', () => {
    expect(formatHours(90)).toBe('1.5')
    expect(formatHours(120)).toBe('2')
  })
})
