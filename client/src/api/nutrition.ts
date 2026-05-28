/**
 * 辅食搭建器 API 封装。
 */
import { del, get, post, uploadFile } from '../utils/request'
import type { BabyGender } from './baby'

export type FoodCategory = 'grain' | 'vegetable' | 'fruit' | 'protein' | 'dairy'
export type FoodStage = 'puree' | 'soft_lumpy' | 'finger_food'
export type AllergenLevel = 'low' | 'medium' | 'high'
export type MealPlanStatus = 'planned' | 'eaten' | 'skipped'
export type MealPlanSource = 'generated' | 'manual'
export type MealType =
  | 'breakfast'
  | 'morning_snack'
  | 'lunch'
  | 'afternoon_snack'
  | 'dinner'
  | 'other'
export type SolidFoodReaction =
  | 'none'
  | 'refuse'
  | 'rash'
  | 'vomit'
  | 'diarrhea'
  | 'other'

export interface FoodItemView {
  id: string
  name: string
  category: FoodCategory
  categoryLabel: string
  minAgeMonth: number
  maxAgeMonth: number | null
  stage: FoodStage
  stageLabel: string
  allergenLevel: AllergenLevel
  allergenLabel: string
  imageUrl: string | null
  introTip: string | null
  nutritionNote?: string | null
  prepareMethod?: string | null
  firstTryAmount?: string | null
  avoidWhen?: string[] | null
  safetyTips?: string[] | null
  sourceName?: string | null
  sourceUrl?: string | null
  triedCount: number
  lastReaction: SolidFoodReaction | null
}

export interface MealPlanItemView {
  id: string
  planDate: string
  weekdayLabel: string
  mealType: MealType
  mealTypeLabel: string
  foodName: string
  foodItemId: string | null
  category: FoodCategory | null
  categoryLabel: string
  stageLabel: string | null
  introTip: string | null
  ingredients: Array<Record<string, unknown>>
  amount: number | null
  status: MealPlanStatus
  source: MealPlanSource
  isNewFood: boolean
  reaction: SolidFoodReaction | null
  reactionNote: string | null
  eatenAt: string | null
  feedingRecordId: string | null
  note: string | null
  photoUrl: string | null
  photoNote: string | null
  photoTakenAt: string | null
}

export type SolidFoodTrialSafetyStatus = 'safe' | 'observing' | 'paused'
export type SolidFoodTrialFilter = 'all' | 'safe' | 'abnormal' | 'paused'

export interface SolidFoodTrialRecordItem {
  foodKey: string
  foodItemId: string | null
  foodName: string
  category: FoodCategory | null
  categoryLabel: string | null
  coverUrl: string | null
  trialCount: number
  firstTriedAt: string
  lastTriedAt: string
  lastReaction: SolidFoodReaction | null
  lastReactionLabel: string
  safetyStatus: SolidFoodTrialSafetyStatus
  hasPhoto: boolean
  latestPhotoUrl: string | null
  autoPlanEligible: boolean
}

export interface SolidFoodTrialRecordsView {
  baby: {
    id: string
    name: string
    ageMonth: number
    ageLabel: string
  }
  summary: {
    totalFoodCount: number
    weekNewFoodCount: number
    pausedCount: number
    abnormalCount: number
  }
  list: SolidFoodTrialRecordItem[]
  total: number
  page: number
  pageSize: number
}

export interface SolidFoodTrialAttemptItem {
  id: string
  eatenAt: string
  weekdayLabel: string
  reaction: SolidFoodReaction | null
  reactionLabel: string
  reactionNote: string | null
  grams: number | null
  spoons: number | null
  note: string | null
  isNewFood: boolean
  photoUrl: string | null
  photoNote: string | null
  photoTakenAt: string | null
  feedingRecordId: string | null
  source: 'plan' | 'manual'
  planDate: string
}

export interface SolidFoodTrialDetailView {
  foodKey: string
  foodItemId: string | null
  foodName: string
  categoryLabel: string | null
  stageLabel: string | null
  allergenLabel: string | null
  coverUrl: string | null
  safetyStatus: SolidFoodTrialSafetyStatus
  trialCount: number
  firstTriedAt: string
  lastTriedAt: string
  autoPlanEligible: boolean
  introTip: string | null
  prepareMethod: string | null
  attempts: SolidFoodTrialAttemptItem[]
}

export interface SolidFoodWeeklyPlanView {
  baby: {
    id: string
    name: string
    gender: BabyGender
    ageMonth: number
    weekNumber: number
    dayInWeek: number
    daysSinceBirth: number
    ageLabel: string
  }
  week: {
    startDate: string
    endDate: string
    title: string
    description: string
  }
  days: Array<{
    date: string
    weekdayLabel: string
    dayOfMonth: number
    isToday: boolean
    hasNewFood: boolean
    hasEaten: boolean
  }>
  progress: {
    plannedCount: number
    eatenCount: number
    newFoodCount: number
    triedFoodCount: number
    pausedCount: number
    abnormalCount: number
  }
  tips: string[]
  todayPlan: MealPlanItemView | null
  plans: MealPlanItemView[]
}

export interface FoodListParams {
  babyId?: string
  category?: FoodCategory
  ageMonth?: number
  keyword?: string
  page?: number
  pageSize?: number
}

export interface EatMealPlanPayload {
  reaction?: SolidFoodReaction
  grams?: number
  spoons?: number
  eatenAt?: string
  reactionNote?: string
  note?: string
  photoUrl?: string
}

export function getSolidFoodWeeklyPlan(
  babyId?: string,
): Promise<SolidFoodWeeklyPlanView> {
  return get<SolidFoodWeeklyPlanView>('/nutrition/solid-food/weekly-plan', {
    babyId,
  })
}

export function generateSolidFoodWeeklyPlan(
  babyId?: string,
): Promise<SolidFoodWeeklyPlanView> {
  return post<SolidFoodWeeklyPlanView>('/nutrition/solid-food/weekly-plan/generate', {
    babyId,
  })
}

export function listSolidFoodItems(
  params: FoodListParams,
): Promise<{ list: FoodItemView[]; total: number; page: number }> {
  return get<{ list: FoodItemView[]; total: number; page: number }>(
    '/nutrition/solid-food/foods',
    params,
  )
}

export function createCustomSolidFood(payload: {
  babyId?: string
  name: string
}): Promise<{ food: FoodItemView; created: boolean }> {
  return post<{ food: FoodItemView; created: boolean }>(
    '/nutrition/solid-food/foods/custom',
    payload,
  )
}

export function listTriedSolidFoods(
  babyId?: string,
): Promise<{ list: FoodItemView[]; total: number }> {
  return get<{ list: FoodItemView[]; total: number }>(
    '/nutrition/solid-food/tried-foods',
    { babyId },
  )
}

export function getSolidFoodTrialRecords(params: {
  babyId?: string
  filter?: SolidFoodTrialFilter
  page?: number
  pageSize?: number
}): Promise<SolidFoodTrialRecordsView> {
  return get<SolidFoodTrialRecordsView>('/nutrition/solid-food/trial-records', params)
}

export function getSolidFoodTrialDetail(params: {
  babyId?: string
  foodKey?: string
  foodItemId?: string
  foodName?: string
}): Promise<SolidFoodTrialDetailView> {
  return get<SolidFoodTrialDetailView>(
    '/nutrition/solid-food/trial-records/detail',
    params,
  )
}

export interface LogRetroactiveTrialPayload {
  babyId?: string
  foodItemId: string
  eatenAt: string
  reaction?: SolidFoodReaction
  grams?: number
  spoons?: number
  reactionNote?: string
  note?: string
}

export function logRetroactiveTrial(payload: LogRetroactiveTrialPayload): Promise<{
  plan: MealPlanItemView
  feedingRecordId: string
  showMedicalTip: boolean
  foodKey: string
  linkedExistingPlan: boolean
}> {
  return post('/nutrition/solid-food/trial-records/log', payload)
}

export function eatSolidFoodPlan(
  planId: string,
  payload: EatMealPlanPayload,
): Promise<{
  plan: MealPlanItemView
  feedingRecordId: string
  showMedicalTip: boolean
}> {
  return post(`/nutrition/solid-food/plans/${planId}/eat`, payload)
}

export function uploadSolidFoodPlanPhoto(
  planId: string,
  filePath: string,
  note?: string,
): Promise<{ plan: MealPlanItemView }> {
  return uploadFile<{ plan: MealPlanItemView }>(
    `/nutrition/solid-food/plans/${planId}/photo`,
    filePath,
    'file',
    note ? { note } : undefined,
  )
}

export function deleteSolidFoodPlanPhoto(planId: string): Promise<{ plan: MealPlanItemView }> {
  return del<{ plan: MealPlanItemView }>(`/nutrition/solid-food/plans/${planId}/photo`)
}
