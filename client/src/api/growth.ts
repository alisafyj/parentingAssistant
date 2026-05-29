import { del, get, post } from '../utils/request'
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
export type MilestoneAbilityType =
  | 'gross_motor'
  | 'fine_motor'
  | 'language'
  | 'cognitive'
  | 'social_emotional'
export type MilestoneNodeStatus = 'achieved' | 'recommended' | 'locked' | 'open'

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
  photoUrl: string | null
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
  mode?: 'born' | 'prenatal'
  baby: {
    id: string
    name: string
    gender: BabyGender
    birthDate?: string | null
    expectedDate?: string | null
    daysUntilDue?: number | null
    weekNumber: number
    dayInWeek: number
    daysSinceBirth: number
    ageLabel: string
  }
  feeding?: {
    date: string
    totalCount: number
    totalAmountMl: number
    breastCount: number
    bottleBreastAmountMl: number
    formulaCount: number
    solidCount: number
    solidSummary: string | null
    records: FeedingRecordView[]
  }
  sleep?: {
    date: string
    totalMinutes: number
    nightMinutes: number
    napCount: number
    napMinutes: number
    records: SleepRecordView[]
  }
  growth?: {
    latest: {
      weightKg: number | null
      heightCm: number | null
      headCircumCm: number | null
      recordDate: string | null
      percentiles: Record<GrowthMetric, number | null>
    }
    charts: Record<
      GrowthMetric,
      {
        unit: string
        points: Array<{ date: string; value: number; percentile: number | null }>
        referenceLines: Array<{
          label: 'P3' | 'P15' | 'P50' | 'P85' | 'P97'
          points: Array<{ month: number; value: number }>
        }>
      }
    >
    history: GrowthRecordView[]
  }
  prenatalConcerns?: {
    pregnancyWeek: number
    feeding: Array<{ title: string; body: string; aiPrompt?: string }>
    sleep: Array<{ title: string; body: string; aiPrompt?: string }>
    growth: Array<{ title: string; body: string; aiPrompt?: string }>
  }
  prenatalGrowth?: PrenatalGrowthDashboard
  emptyState?: {
    title: string
    content: string
  }
}

export interface MilestoneNodeView {
  id: string
  milestoneCode: string
  title: string
  description: string
  abilityType: MilestoneAbilityType
  suggestedStartWeek: number
  suggestedEndWeek: number
  ageMonthLabel: string
  icon: string
  importance: number
  sortOrder: number
  sourceNote: string | null
  status: MilestoneNodeStatus
  locked: boolean
  achievedDate: string | null
  note: string | null
}

export interface MilestoneAbilityView {
  type: MilestoneAbilityType
  label: string
  themeColor: string
  achievedCount: number
  totalCount: number
  nodes: MilestoneNodeView[]
}

export interface MilestoneTreeView {
  mode: 'normal' | 'prenatal'
  baby: {
    id: string
    name: string
    weekNumber: number
    ageLabel: string
  }
  summary: {
    achievedCount: number
    totalCount: number
    currentWeekRecommendedCount: number
  }
  abilities: MilestoneAbilityView[]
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

export interface PrenatalUltrasoundRecord {
  id: string
  examDate: string
  pregnancyWeek: number
  pregnancyDay: number
  bpdMm: number | null
  acMm: number | null
  flMm: number | null
  hcMm: number | null
  efwGrams: number | null
  efwPercentile: number | null
  bpdPercentile: number | null
  acPercentile: number | null
  flPercentile: number | null
  hcPercentile: number | null
  formulaCode: string | null
  formulaLabel: string
  note: string | null
  createdAt: string
  updatedAt: string
}

export interface PrenatalGrowthDashboard {
  pregnancyWeek: number
  pregnancyDay: number
  referenceWeight: {
    p10Grams: number
    p50Grams: number
    p90Grams: number
  } | null
  latestRecord: PrenatalUltrasoundRecord | null
  recordCount: number
  standardsSource: string
}

export interface UpsertPrenatalUltrasoundPayload {
  examDate: string
  pregnancyWeek: number
  pregnancyDay?: number
  bpdMm?: number
  acMm?: number
  flMm?: number
  hcMm?: number
  note?: string
}

export interface CreateGrowthRecordPayload {
  recordDate: string
  weightKg?: number
  heightCm?: number
  headCircumCm?: number
  note?: string
}

export interface AchieveMilestonePayload {
  achievedDate?: string
  note?: string
}

export interface AchieveMilestoneResult {
  achieved: true
  achievedDate: string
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

export function getMilestoneTree(
  babyId: string,
  params?: { abilityType?: MilestoneAbilityType; includeFuture?: boolean },
): Promise<MilestoneTreeView> {
  return get<MilestoneTreeView>(`/growth/baby/${babyId}/milestones/tree`, {
    ...params,
    includeFuture:
      params?.includeFuture === undefined ? undefined : String(params.includeFuture),
  })
}

export function achieveGrowthMilestone(
  babyId: string,
  milestoneId: string,
  data: AchieveMilestonePayload,
): Promise<AchieveMilestoneResult> {
  return post<AchieveMilestoneResult>(
    `/growth/baby/${babyId}/milestones/${milestoneId}/achieve`,
    data,
  )
}

export interface SleepPatternView {
  weekStart: string
  weekEnd: string
  weekdayLabels: string[]
  heatmap: Array<{ weekday: number; hour: number; minutes: number }>
  dailyTotals: Array<{
    date: string
    weekday: number
    weekdayLabel: string
    totalMinutes: number
  }>
  weeklyAverageMinutes: number
  whoRecommendation: {
    minHours: number
    maxHours: number
    label: string
  }
  insights: string[]
}

export function getSleepPattern(
  babyId: string,
  params?: { weekOffset?: number },
): Promise<SleepPatternView> {
  return get<SleepPatternView>(`/growth/baby/${babyId}/sleep-pattern`, params)
}

export function listPrenatalUltrasoundRecords(
  babyId: string,
): Promise<PrenatalUltrasoundRecord[]> {
  return get<PrenatalUltrasoundRecord[]>(
    `/growth/baby/${babyId}/prenatal-ultrasound-records`,
  )
}

export function getPrenatalUltrasoundRecord(
  babyId: string,
  recordId: string,
): Promise<PrenatalUltrasoundRecord> {
  return get<PrenatalUltrasoundRecord>(
    `/growth/baby/${babyId}/prenatal-ultrasound-records/${recordId}`,
  )
}

export function upsertPrenatalUltrasoundRecord(
  babyId: string,
  data: UpsertPrenatalUltrasoundPayload,
): Promise<PrenatalUltrasoundRecord> {
  return post<PrenatalUltrasoundRecord>(
    `/growth/baby/${babyId}/prenatal-ultrasound-records`,
    data,
  )
}

export function deletePrenatalUltrasoundRecord(
  babyId: string,
  recordId: string,
): Promise<{ success: boolean }> {
  return del<{ success: boolean }>(
    `/growth/baby/${babyId}/prenatal-ultrasound-records/${recordId}`,
  )
}
