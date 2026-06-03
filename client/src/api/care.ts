/**
 * 护理专题 API
 */
import { get } from '../utils/request'

export type CareAudience = 'baby' | 'maternal'

export interface CareTopicListItem {
  code: string
  audience: CareAudience
  category: string
  categoryLabel: string
  title: string
  summary: string
  weekLabel?: string
  isWeeklyPick?: boolean
}

export interface CareRelatedGame {
  code: string
  id: string
  title: string
}

export interface CareTopicDetail extends CareTopicListItem {
  sections: Array<{ heading: string; body: string }>
  safetyNotes: string[]
  disclaimer: string
  coverImage?: string
  illustrationImage?: string
  relatedGames: CareRelatedGame[]
  relatedAiPrompt?: string
}

export interface CareTopicListResult {
  list: CareTopicListItem[]
  total: number
  page: number
  pageSize: number
  categories: Record<string, string>
  weeklyPickCodes: string[]
}

export interface ListCareTopicsParams {
  audience: CareAudience
  category?: string
  babyId?: string
  weekNumber?: number
  pregnancyWeek?: number
  page?: number
  pageSize?: number
}

export function listCareTopics(
  params: ListCareTopicsParams,
): Promise<CareTopicListResult> {
  return get<CareTopicListResult>('/care/topics', params)
}

export function getCareTopicDetail(
  code: string,
  params?: { babyId?: string; weekNumber?: number; pregnancyWeek?: number },
): Promise<CareTopicDetail> {
  return get<CareTopicDetail>(`/care/topics/${code}`, params)
}

export function getCareWeeklyPicks(
  params: Pick<ListCareTopicsParams, 'audience' | 'babyId' | 'weekNumber' | 'pregnancyWeek'>,
): Promise<CareTopicListItem[]> {
  return get<CareTopicListItem[]>('/care/topics/weekly-picks', params)
}
