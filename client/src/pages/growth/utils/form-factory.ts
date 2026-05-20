/**
 * 成长页表单初始状态工厂
 */
import type { FeedingFormState, GrowthFormState, SleepFormState } from '../types'
import { toHm, toYmd } from './date'

export function createEmptyFeedingForm(now = new Date()): FeedingFormState {
  return {
    type: 'formula',
    date: toYmd(now),
    time: toHm(now),
    endTime: toHm(now),
    amount: '',
    foodName: '米粉糊',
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
