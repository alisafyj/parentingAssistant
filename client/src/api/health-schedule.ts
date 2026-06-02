/**
 * 疫苗与儿保健康日程 API
 */
import { get, patch, post } from '../utils/request'

export type HealthScheduleType = 'vaccine' | 'checkup'

export type HealthScheduleItemStatus =
  | 'pending'
  | 'completed'
  | 'postponed'
  | 'skipped'

export interface HealthScheduleItemView {
  id: string
  babyId: string
  definitionId: string | null
  scheduleType: HealthScheduleType
  title: string
  doseLabel: string | null
  plannedDate: string
  actualDate: string | null
  status: HealthScheduleItemStatus
  source: string
  postponeCount: number
  skipReason: string | null
  note: string | null
  tips: string | null
  displayText: string
  actionText: string
}

export interface ListHealthScheduleParams {
  babyId: string
  scheduleType?: HealthScheduleType
  status?: HealthScheduleItemStatus
}

export interface HealthScheduleSummaryView {
  babyId: string
  completedCount: number
  totalCount: number
  skippedCount: number
  pendingCount: number
  overdueCount: number
  vaccineCompleted: number
  vaccineTotal: number
  checkupCompleted: number
  checkupTotal: number
  nextItem: HealthScheduleItemView | null
  nextCountdownText: string | null
  nextStatusTone: 'normal' | 'today' | 'overdue' | 'all_done'
}

export function getHealthScheduleSummary(
  babyId: string,
): Promise<HealthScheduleSummaryView> {
  return get<HealthScheduleSummaryView>('/health-schedule/baby/summary', { babyId })
}

export function listHealthScheduleItems(
  params: ListHealthScheduleParams,
): Promise<HealthScheduleItemView[]> {
  return get<HealthScheduleItemView[]>('/health-schedule/baby/items', params)
}

export function regenerateHealthSchedule(babyId: string): Promise<{ ok: boolean }> {
  return post<{ ok: boolean }>(`/health-schedule/baby/${babyId}/generate`, {})
}

export interface UpdateHealthScheduleItemPayload {
  status?: HealthScheduleItemStatus
  plannedDate?: string
  actualDate?: string
  skipReason?: string
  note?: string
}

export function updateHealthScheduleItem(
  itemId: string,
  payload: UpdateHealthScheduleItemPayload,
): Promise<HealthScheduleItemView> {
  return patch<HealthScheduleItemView>(`/health-schedule/items/${itemId}`, payload)
}

/** 与后端 VaccineClass 枚举一致 */
export type VaccineClass = 'national_class1' | 'class2'

export type HealthScheduleVaccineSeriesKey =
  | 'pentavalent'
  | 'pcv13'
  | 'rotavirus'
  | 'varicella'
  | 'ev71'
  | 'influenza'

export interface HealthScheduleDefinitionView {
  id: string
  code: string
  scheduleType: HealthScheduleType
  name: string
  doseLabel: string | null
  vaccineClass: VaccineClass | null
  recommendedDayOffset: number
  seriesKey: HealthScheduleVaccineSeriesKey | null
  alreadyInPlan: boolean
  tips: string | null
}

export interface HealthScheduleSeriesOptionView {
  key: HealthScheduleVaccineSeriesKey
  label: string
  doseCount: number
  enabled: boolean
}

export interface HealthSchedulePlanPreferencesView {
  babyId: string
  usePentavalentReplacement: boolean
  enabledSeries: HealthScheduleVaccineSeriesKey[]
  seriesOptions: HealthScheduleSeriesOptionView[]
}

export interface ListDefinitionsParams {
  scheduleType?: HealthScheduleType
  vaccineClass?: VaccineClass
  forBabyId?: string
}

export function listHealthScheduleDefinitions(
  params?: ListDefinitionsParams,
): Promise<HealthScheduleDefinitionView[]> {
  return get<HealthScheduleDefinitionView[]>('/health-schedule/definitions', params)
}

export function getHealthSchedulePreferences(
  babyId: string,
): Promise<HealthSchedulePlanPreferencesView> {
  return get<HealthSchedulePlanPreferencesView>(
    `/health-schedule/baby/${babyId}/preferences`,
  )
}

export interface UpdateHealthSchedulePreferencesPayload {
  usePentavalentReplacement: boolean
  enabledSeries: HealthScheduleVaccineSeriesKey[]
}

export interface HealthSchedulePreferencePreviewView {
  pendingToSkipCount: number
}

export function previewHealthSchedulePreferences(
  babyId: string,
  payload: UpdateHealthSchedulePreferencesPayload,
): Promise<HealthSchedulePreferencePreviewView> {
  return post<HealthSchedulePreferencePreviewView>(
    `/health-schedule/baby/${babyId}/preferences/preview`,
    payload,
  )
}

export interface HealthSchedulePreferenceApplyView {
  ok: boolean
  skippedCount: number
  createdCount: number
}

export function updateHealthSchedulePreferences(
  babyId: string,
  payload: UpdateHealthSchedulePreferencesPayload,
): Promise<HealthSchedulePreferenceApplyView> {
  return patch<HealthSchedulePreferenceApplyView>(
    `/health-schedule/baby/${babyId}/preferences`,
    payload,
  )
}

export interface CreateHealthScheduleItemPayload {
  scheduleType: HealthScheduleType
  definitionId?: string
  title?: string
  doseLabel?: string
  plannedDate: string
  status?: HealthScheduleItemStatus
  actualDate?: string
  note?: string
}

export function createHealthScheduleItem(
  babyId: string,
  payload: CreateHealthScheduleItemPayload,
): Promise<HealthScheduleItemView> {
  return post<HealthScheduleItemView>(`/health-schedule/baby/${babyId}/items`, payload)
}
