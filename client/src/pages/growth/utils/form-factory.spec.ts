import { describe, expect, it } from 'vitest'
import {
  createEmptyFeedingForm,
  createEmptyGrowthForm,
  createEmptySleepForm,
} from './form-factory'

describe('growth form factory', () => {
  const fixed = new Date(2026, 4, 20, 10, 0, 0)

  it('createEmptyFeedingForm 默认配方奶', () => {
    const form = createEmptyFeedingForm(fixed)
    expect(form.type).toBe('formula')
    expect(form.breastMode).toBe('direct')
    expect(form.date).toBe('2026-05-20')
    expect(form.time).toBe('10:00')
  })

  it('createEmptyFeedingForm 补录模式默认一小时前', () => {
    const form = createEmptyFeedingForm(fixed, 'backfill')
    expect(form.date).toBe('2026-05-20')
    expect(form.time).toBe('09:00')
  })

  it('createEmptySleepForm 结束时间 +90 分钟', () => {
    const form = createEmptySleepForm(fixed)
    expect(form.endTime).toBe('11:30')
    expect(form.quality).toBe('good')
  })

  it('createEmptyGrowthForm 日期为当天', () => {
    const form = createEmptyGrowthForm(fixed)
    expect(form.recordDate).toBe('2026-05-20')
  })
})
