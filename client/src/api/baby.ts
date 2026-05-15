import { get, post } from '../utils/request'

export type BabyProfileMode = 'born' | 'due'
export type BabyGender = 'male' | 'female' | 'undisclosed'
export type BabyFeedingType = 'breast' | 'formula' | 'mixed'

export interface CreateBabyPayload {
  mode: BabyProfileMode
  babies: Array<{ name: string }>
  birthDate?: string
  expectedDate?: string
  gender: BabyGender
  feedingType?: BabyFeedingType
  allergyInfo?: string
}

export interface CreatedBabyItem {
  id: string
  name: string
}

export interface CreateBabyResult {
  babies: CreatedBabyItem[]
}

export interface BabyListItem {
  id: string
  name: string
  gender: BabyGender
  birthDate?: string | null
  expectedDate?: string | null
  avatarUrl?: string | null
  role?: string
}

/** 创建宝宝档案（支持多胞胎同批创建） */
export function createBabyProfile(
  data: CreateBabyPayload,
): Promise<CreateBabyResult> {
  return post<CreateBabyResult>('/baby', data)
}

/** 当前用户可访问的宝宝列表 */
export function listBabies(): Promise<BabyListItem[]> {
  return get<BabyListItem[]>('/baby')
}
