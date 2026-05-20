/**
 * 成长页局部类型定义
 */
import type { FeedingRecordType, GrowthMetric, SleepQuality } from '../../api/growth'

export type GrowthTabKey = 'feeding' | 'sleep' | 'growth'

export type GrowthModalKey = 'feeding' | 'sleep' | 'growth' | null

export interface FeedingFormState {
  type: FeedingRecordType
  date: string
  time: string
  endTime: string
  amount: string
  foodName: string
  spoons: string
  grams: string
  note: string
}

export interface SleepFormState {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  quality: SleepQuality
  note: string
}

export interface GrowthFormState {
  recordDate: string
  weightKg: string
  heightCm: string
  headCircumCm: string
  note: string
}

export interface GrowthPickerEvent {
  detail: {
    value: string | number | Array<string | number>
  }
}

export interface GrowthInputEvent {
  detail: {
    value: string
  }
}

export type { GrowthMetric }
