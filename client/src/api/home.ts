import { get, post } from '../utils/request'
import type { BabyGender } from './baby'

export type WeekDotState = 'past' | 'today' | 'future'
export type TodayActionType = 'vaccine' | 'game' | 'sleep' | 'feeding'

export interface WeekNavItem {
  weekNumber: number
  dateRange: string
  selected: boolean
  completed: boolean
  locked: boolean
  dots: WeekDotState[]
}

export interface HomeDashboard {
  baby: {
    id: string
    name: string
    gender: BabyGender
    weekNumber: number
    dayInWeek: number
    daysSinceBirth: number
    ageLabel: string
  }
  weekNav: WeekNavItem[]
  milestoneCard: {
    id: string
    title: string
    content: string
    achieved: boolean
    encouragement: string
    achievedDate?: string
  }
  faqCard: {
    title: string
    content: string
    actions: Array<{ text: string; type: string }>
  }
  gameCard: {
    id?: string
    title: string
    description: string
  }
  todayActions: Array<{
    id: string
    type: TodayActionType
    icon: string
    text: string
    actionText: string
  }>
  quote: {
    text: string
    remainingRefreshCount: number
  }
}

export interface HomeDashboardParams {
  babyId?: string
  weekNumber?: number
}

export interface QuoteRefreshResult {
  text: string
  remainingRefreshCount: number
}

export interface AchieveMilestoneResult {
  achieved: true
  achievedDate: string
}

export function getHomeDashboard(
  params?: HomeDashboardParams,
): Promise<HomeDashboard> {
  return get<HomeDashboard>('/home/dashboard', params)
}

export function refreshHomeQuote(): Promise<QuoteRefreshResult> {
  return get<QuoteRefreshResult>('/home/quote/refresh')
}

export function achieveMilestone(
  babyId: string,
  milestoneId: string,
): Promise<AchieveMilestoneResult> {
  return post<AchieveMilestoneResult>(
    `/home/baby/${babyId}/milestones/${milestoneId}/achieve`,
  )
}
