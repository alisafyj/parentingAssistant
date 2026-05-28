/**
 * 成长页表单初始状态工厂
 */
import type { FeedingFormState, GrowthFormState, SleepFormState } from '../types'
import type { FeedingModalMode } from '../types'
import { toHm, toYmd } from './date'

export function createEmptyFeedingForm(
  now = new Date(),
  mode: FeedingModalMode = 'now',
): FeedingFormState {
  const backfillStart =
    mode === 'backfill' ? new Date(now.getTime() - 60 * 60 * 1000) : now
  const end = new Date(backfillStart.getTime() + 20 * 60 * 1000)
  return {
    type: 'formula',
    breastMode: 'direct',
    date: toYmd(backfillStart),
    time: toHm(backfillStart),
    endDate: toYmd(end),
    endTime: toHm(end),
    amount: '',
    solidFoodSource: 'library',
    foodItemId: null,
    mealPlanId: null,
    foodName: '',
    spoons: '',
    grams: '',
    note: '',
  }
}

export function createEmptySleepForm(now = new Date()): SleepFormState {
  const end = new Date(now.getTime() + 90 * 60 * 1000)
  return {
    startDate: toYmd(now),
    startTime: toHm(now),
    endDate: toYmd(end),
    endTime: toHm(end),
    quality: 'good',
    note: '',
  }
}

export function createEmptyGrowthForm(now = new Date()): GrowthFormState {
  return {
    recordDate: toYmd(now),
    weightKg: '',
    heightCm: '',
    headCircumCm: '',
    note: '',
  }
}
