import { describe, expect, it } from 'vitest'
import type { FeedingFormState } from '../types'
import { buildFeedingSubmitResult } from './feeding-submit'

const NOW = new Date(2026, 4, 27, 12, 0, 0)

function baseForm(overrides: Partial<FeedingFormState> = {}): FeedingFormState {
  return {
    type: 'formula',
    breastMode: 'direct',
    date: '2026-05-27',
    time: '11:00',
    endDate: '2026-05-27',
    endTime: '11:30',
    amount: '120',
    solidFoodSource: 'library',
    foodItemId: 'rice',
    mealPlanId: null,
    foodName: '米粉糊',
    spoons: '3',
    grams: '',
    note: '',
    ...overrides,
  }
}

describe('buildFeedingSubmitResult', () => {
  it('配方奶需有效奶量', () => {
    const result = buildFeedingSubmitResult(baseForm({ amount: '' }), NOW)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.message).toContain('喝入量')
    }
  })

  it('瓶喂母乳写入 bottle_breast 类型', () => {
    const result = buildFeedingSubmitResult(
      baseForm({
        type: 'breast',
        breastMode: 'bottle',
        amount: '90',
      }),
      NOW,
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.payload.type).toBe('bottle_breast')
      expect(result.payload.amount).toBe(90)
    }
  })

  it('亲喂跨天结束时间', () => {
    const result = buildFeedingSubmitResult(
      baseForm({
        type: 'breast',
        breastMode: 'direct',
        date: '2026-05-26',
        time: '23:30',
        endDate: '2026-05-27',
        endTime: '00:10',
      }),
      NOW,
      'backfill',
    )
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.payload.type).toBe('breast')
      expect(result.payload.endTime).toBeDefined()
      expect(new Date(result.payload.endTime!).getTime()).toBeGreaterThan(
        new Date(result.payload.startTime).getTime(),
      )
    }
  })

  it('拒绝未来开始时间', () => {
    const result = buildFeedingSubmitResult(
      baseForm({
        date: '2026-05-27',
        time: '13:00',
      }),
      NOW,
    )
    expect(result.ok).toBe(false)
  })

  it('辅食需名称且至少一项份量', () => {
    const noAmount = buildFeedingSubmitResult(
      baseForm({ type: 'solid', spoons: '', grams: '' }),
      NOW,
    )
    expect(noAmount.ok).toBe(false)

    const ok = buildFeedingSubmitResult(
      baseForm({ type: 'solid', spoons: '2', grams: '' }),
      NOW,
    )
    expect(ok.ok).toBe(true)
  })
})
