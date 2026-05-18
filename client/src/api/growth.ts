import { get, post } from '../utils/request'
import type { BabyGender } from './baby'

export type GrowthTab = 'feeding' | 'sleep' | 'growth'
export type FeedingRecordType =
  | 'breast'
  | 'bottle_breast'
  | 'formula'
  | 'solid'
  | 'water'
export type SleepQuality = 'good' | 'average' | 'poor'
export type GrowthMetric = 'weightKg' | 'heightCm' | 'headCircumCm'

export interface FeedingRecordView {
  id: string
  type: FeedingRecordType
  startTime: string
  endTime: string | null
  amount: number | null
  foodDetail: Record<string, unknown> | null
  note: string | null
  displayTime: string
  displayText: string
}

export interface SleepRecordView {
  id: string
  startTime: string
  endTime: string | null
  durationMin: number | null
  quality: SleepQuality | null
  note: string | null
  displayTime: string
  displayText: string
}

export interface GrowthRecordView {
  id: string
  recordDate: string
  weightKg: number | null
  heightCm: number | null
  headCircumCm: number | null
  note: string | null
  createdAt: string
}

export interface GrowthDashboard {
  baby: {
    id: string
    name: string
    gender: BabyGender
    weekNumber: number
    dayInWeek: number
    daysSinceBirth: number
    ageLabel: string
  }
  feeding: {
    date: string
    totalCount: number
    totalAmountMl: number
    breastCount: number
    formulaCount: number
    solidCount: number
    solidSummary: string | null
    records: FeedingRecordView[]
  }
  sleep: {
    date: string
    totalMinutes: number
    nightMinutes: number
    napCount: number
    napMinutes: number
    records: SleepRecordView[]
  }
  growth: {
    latest: {
      weightKg: number | null
      heightCm: number | null
      headCircumCm: number | null
      recordDate: string | null
    }
    charts: Record<
      GrowthMetric,
      {
        unit: string
        points: Array<{ date: string; value: number }>
        referenceLines: Array<{
          label: 'P15' | 'P50' | 'P85'
          points: Array<{ month: number; value: number }>
        }>
      }
    >
    history: GrowthRecordView[]
  }
}

export interface CreateFeedingRecordPayload {
  type: FeedingRecordType
  startTime: string
  endTime?: string
  amount?: number
  foodDetail?: Record<string, unknown>
  note?: string
}

export interface CreateSleepRecordPayload {
  startTime: string
  endTime?: string
  quality?: SleepQuality
  note?: string
}

export interface CreateGrowthRecordPayload {
  recordDate: string
  weightKg?: number
  heightCm?: number
  headCircumCm?: number
  note?: string
}

export function getGrowthDashboard(
  params?: { babyId?: string },
): Promise<GrowthDashboard> {
  return get<GrowthDashboard>('/growth/dashboard', params)
}

export function createFeedingRecord(
  babyId: string,
  data: CreateFeedingRecordPayload,
): Promise<FeedingRecordView> {
  return post<FeedingRecordView>(`/growth/baby/${babyId}/feeding-records`, data)
}

export function createSleepRecord(
  babyId: string,
  data: CreateSleepRecordPayload,
): Promise<SleepRecordView> {
  return post<SleepRecordView>(`/growth/baby/${babyId}/sleep-records`, data)
}

export function createGrowthRecord(
  babyId: string,
  data: CreateGrowthRecordPayload,
): Promise<GrowthRecordView> {
  return post<GrowthRecordView>(`/growth/baby/${babyId}/growth-records`, data)
}
