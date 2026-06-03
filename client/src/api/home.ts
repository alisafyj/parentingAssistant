import { get, post } from '../utils/request'
import type { BabyGender } from './baby'

export type WeekDotState = 'past' | 'today' | 'future'
export type TodayActionType = 'vaccine' | 'checkup' | 'game' | 'sleep' | 'feeding'
export type DueTodayActionType =
  | 'hospital_bag'
  | 'birth_transition'
  | 'prenatal_tip'
  | 'overdue_reminder'

export interface WeekNavItem {
  weekNumber: number
  dateRange: string
  selected: boolean
  completed: boolean
  locked: boolean
  dots: WeekDotState[]
}

export interface DueWeekNavItem {
  pregnancyWeek: number
  label: string
  selected: boolean
  locked: boolean
}

export interface PrenatalCard {
  title: string
  content: string
  sourceName: string
}

export interface BornHomeDashboard {
  mode: 'born'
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
    actions: Array<{
      text: string
      type: string
      targetKind?:
        | 'education_game'
        | 'care_topic'
        | 'growth_feeding'
        | 'growth_sleep'
      gameId?: string
      careTopicCode?: string
      sectionAnchor?: string
    }>
  }
  careWeeklyTip?: {
    code: string
    title: string
    summary: string
    audience: 'baby' | 'maternal'
  } | null
  gameCard: {
    /** 早教游戏 id（非计划 id） */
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
    gameId?: string
  }>
  quote: {
    text: string
    remainingRefreshCount: number
  }
}

export interface DueHomeDashboard {
  mode: 'due'
  baby: {
    id: string
    name: string
    gender: BabyGender
    expectedDate: string
    daysUntilDue: number
    overdueDays: number
    pregnancyWeek: number | null
    pregnancyDayInWeek: number | null
    ageLabel: string
    isOverdueWarning: boolean
  }
  dueNav: DueWeekNavItem[]
  prenatalCards: {
    babyChange: PrenatalCard
    motherChange: PrenatalCard
    prepareTask: PrenatalCard
  }
  prenatalEduSummary: {
    pregnancyWeek: number
    theme: string
    themeDescription: string
    activityCount: number
  }
  todayActions: Array<{
    id: string
    type: DueTodayActionType
    icon: string
    text: string
    actionText: string
  }>
  birthTransition?: {
    title: string
    content: string
    actionText: string
  }
  hospitalBagSummary: {
    total: number
    checked: number
    progressText: string
  }
  careWeeklyTip?: {
    code: string
    title: string
    summary: string
    audience: 'baby' | 'maternal'
  } | null
  quote: {
    text: string
    remainingRefreshCount: number
  }
}

export type HomeDashboard = BornHomeDashboard | DueHomeDashboard

/** @deprecated 使用 BornHomeDashboard */
export type HomeDashboardBorn = BornHomeDashboard

export function isDueHomeDashboard(
  dashboard: HomeDashboard,
): dashboard is DueHomeDashboard {
  return dashboard.mode === 'due'
}

export function isBornHomeDashboard(
  dashboard: HomeDashboard,
): dashboard is BornHomeDashboard {
  return dashboard.mode === 'born'
}

export interface HomeDashboardParams {
  babyId?: string
  weekNumber?: number
  pregnancyWeek?: number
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

export function refreshHomeQuote(
  profileMode?: 'due' | 'born',
): Promise<QuoteRefreshResult> {
  return get<QuoteRefreshResult>(
    '/home/quote/refresh',
    profileMode ? { profileMode } : undefined,
  )
}

export function achieveMilestone(
  babyId: string,
  milestoneId: string,
): Promise<AchieveMilestoneResult> {
  return post<AchieveMilestoneResult>(
    `/home/baby/${babyId}/milestones/${milestoneId}/achieve`,
  )
}
