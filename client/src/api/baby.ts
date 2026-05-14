import { post } from '../utils/request'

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

/** 创建宝宝档案（支持多胞胎同批创建） */
export function createBabyProfile(
  data: CreateBabyPayload,
): Promise<CreateBabyResult> {
  return post<CreateBabyResult>('/baby', data)
}
import type { CurrentBabyState } from '../types/user'

/** 占位：宝宝档案列表（后续对接 GET /baby 等） */
export async function listBabies(): Promise<CurrentBabyState[]> {
  return Promise.reject(
    new Error('[baby] listBabies 尚未对接后端，请在 api/baby.ts 中实现'),
  )
}

/** 占位：创建宝宝（后续对接 POST /baby 等） */
export async function createBaby(
  _payload: Record<string, unknown>,
): Promise<CurrentBabyState> {
  return Promise.reject(
    new Error('[baby] createBaby 尚未对接后端，请在 api/baby.ts 中实现'),
  )
}
