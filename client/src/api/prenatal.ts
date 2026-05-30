/**
 * 预产期模式：待产包、孕周详情与孕期内容 API。
 */
import { get, patch } from '../utils/request'

export interface HospitalBagItemView {
  code: string
  category: string
  title: string
  description: string
  quantityHint?: string
  tips?: string[]
  recommendedStartWeek: number
  required: boolean
  sourceName: string
  sortOrder: number
  checked: boolean
  checkedAt: string | null
  note: string | null
}

export interface HospitalBagIntro {
  title: string
  subtitle: string
  tips: string[]
}

export interface HospitalBagView {
  babyId: string
  intro: HospitalBagIntro
  categories: Array<{
    key: string
    label: string
    description?: string
    icon?: string
  }>
  items: HospitalBagItemView[]
  summary: {
    total: number
    checked: number
    requiredTotal: number
    requiredChecked: number
    progressText: string
  }
}

export interface PrenatalWeekSection {
  key: string
  title: string
  body: string
}

export type PrenatalWeekRelatedActionType =
  | 'hospital_bag'
  | 'ai'
  | 'birth_transition'
  | 'prenatal_edu'

export interface PrenatalWeekRelatedAction {
  type: PrenatalWeekRelatedActionType
  label: string
  prompt?: string
}

export interface PrenatalWeekDetailView {
  babyId: string
  pregnancyWeek: number
  title: string
  visualHint: string | null
  babyChange: string
  motherChange: string
  prepareTask: string
  safetyTip: string
  sections: PrenatalWeekSection[]
  relatedActions: PrenatalWeekRelatedAction[]
  sourceName: string
  sourceUrl: string | null
}

export function getHospitalBag(babyId?: string): Promise<HospitalBagView> {
  return get<HospitalBagView>('/prenatal/hospital-bag', { babyId })
}

export type PrenatalEduActivityType =
  | 'music'
  | 'language'
  | 'interaction'
  | 'mindfulness'
  | 'prepare'
  | 'partner'

export interface PrenatalEduActivityDetailView {
  code: string
  type: PrenatalEduActivityType
  title: string
  durationMin: number
  steps: string[]
  safetyNote: string
  sourceName: string
  coverImage?: string
  aiPrompt: string
  partnerFriendly: boolean
  pregnancyWeek: number
  theme: string
  themeDescription: string
  sourceUrl?: string
}

export function getPrenatalEduActivity(
  code: string,
): Promise<PrenatalEduActivityDetailView> {
  return get<PrenatalEduActivityDetailView>(
    `/prenatal/edu-activities/${encodeURIComponent(code)}`,
  )
}

export function getPrenatalWeekDetail(
  week: number,
  babyId?: string,
): Promise<PrenatalWeekDetailView> {
  return get<PrenatalWeekDetailView>(`/prenatal/weeks/${week}`, { babyId })
}

export function patchHospitalBagItem(
  itemCode: string,
  payload: { babyId: string; checked: boolean; note?: string },
): Promise<HospitalBagItemView> {
  return patch<HospitalBagItemView>(
    `/prenatal/hospital-bag/${itemCode}`,
    payload,
  )
}
