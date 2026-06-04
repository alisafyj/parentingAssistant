/**
 * 早教模块 API 封装。
 */
import { get, post } from '../utils/request'
import type { BabyGender } from './baby'

export type GameModule =
  | 'gross_motor'
  | 'fine_motor'
  | 'language'
  | 'cognitive'
  | 'social_emotional'

export type PlanStatus = 'planned' | 'joined' | 'interacted' | 'skipped'

export interface PlanItemView {
  id: string
  gameId: string | null
  title: string
  description: string | null
  purpose: string | null
  module: GameModule | null
  moduleLabel: string
  status: PlanStatus
  scheduledDate: string
  durationMin: number | null
  coverImage: string | null
  completedAt: string | null
  isJoined: boolean
}

export interface WeeklyPlanView {
  mode?: 'born' | 'due'
  baby: {
    id: string
    name: string
    gender: BabyGender
    weekNumber: number
    dayInWeek: number
    daysSinceBirth: number
    ageLabel: string
  }
  week: {
    weekNumber: number
    themeTitle: string
    themeDescription: string
  }
  skillProgress: Array<{
    module: GameModule
    label: string
    done: number
    total: number
  }>
  today: {
    weekdayLabel: string
    date: string
    featured: PlanItemView | null
    others: PlanItemView[]
  }
  weekend: {
    dates: string[]
    hint: string
    items: PlanItemView[]
  }
  plans: PlanItemView[]
  emptyState?: {
    title: string
    content: string
    actionText: string
    actionType: 'browse_library' | 'home'
  }
  prenatalPlan?: {
    pregnancyWeek: number
    theme: string
    themeDescription: string
    activities: Array<{
      code: string
      type: string
      title: string
      durationMin: number
      steps: string[]
      safetyNote: string
      sourceName: string
      aiPrompt: string
      partnerFriendly: boolean
      coverImage?: string
    }>
  }
}

export interface GameListItemView {
  id: string
  title: string
  description: string | null
  module: GameModule
  moduleLabel: string
  durationMin: number | null
  coverImage: string | null
  minAgeMonth: number
  maxAgeMonth: number
  isBookmarked: boolean
  previewOnly?: boolean
}

export interface GameDetailView extends GameListItemView {
  purpose: string | null
  materials: string | null
  steps: Array<Record<string, unknown>> | null
  tips: string | null
  safetyTips: string[] | null
  source: string | null
  sourceName: string | null
  sourceUrl: string | null
  videoUrl: string | null
  galleryImages: string[] | null
}

export interface GameListResult {
  mode?: 'born' | 'due'
  list: GameListItemView[]
  total: number
  page: number
  previewNotice?: string
}

export interface MyPlanView {
  mode?: 'born' | 'due'
  date: string
  items: PlanItemView[]
  emptyState?: {
    title: string
    content: string
    actionText: string
  }
}

export interface GameListParams {
  babyId?: string
  minAgeMonth?: number
  maxAgeMonth?: number
  module?: GameModule
  keyword?: string
  page?: number
  pageSize?: number
}

export function getWeeklyPlan(
  babyId?: string,
  pregnancyWeek?: number,
): Promise<WeeklyPlanView> {
  return get<WeeklyPlanView>('/education/weekly-plan', {
    babyId,
    pregnancyWeek,
  })
}

export function listEducationGames(
  params: GameListParams,
): Promise<GameListResult> {
  return get<GameListResult>('/education/games', params, {
    skipAuth: !params.babyId,
  })
}

export function getEducationGameDetail(
  gameId: string,
): Promise<GameDetailView> {
  return get<GameDetailView>(`/education/games/${gameId}`, undefined, {
    skipAuth: true,
  })
}

export function getMyPlan(
  params: { babyId?: string; date?: string },
): Promise<MyPlanView> {
  return get<MyPlanView>('/education/my-plan', params)
}

export function joinEducationPlan(planId: string): Promise<PlanItemView> {
  return post<PlanItemView>(`/education/plans/${planId}/join`)
}

export function leaveEducationPlan(planId: string): Promise<PlanItemView> {
  return post<PlanItemView>(`/education/plans/${planId}/leave`)
}

export function interactEducationPlan(
  planId: string,
  data: { emotion?: string; note?: string },
): Promise<PlanItemView> {
  return post<PlanItemView>(`/education/plans/${planId}/interact`, data)
}
