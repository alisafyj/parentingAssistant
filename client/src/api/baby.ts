import { get, patch, post, uploadFile } from '../utils/request'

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
  feedingType?: BabyFeedingType | null
  allergyInfo?: string | null
  role?: string
  profileMode?: BabyProfileMode
  daysUntilDue?: number | null
  overdueDays?: number | null
  pregnancyWeek?: number | null
  isOverdueWarning?: boolean
  dueAgeLabel?: string | null
}

export interface UpdateBabyPayload {
  name?: string
  gender?: BabyGender
  birthDate?: string | null
  expectedDate?: string | null
  feedingType?: BabyFeedingType | null
  allergyInfo?: string | null
  avatarUrl?: string | null
}

export interface BabyProfileView extends BabyListItem {
  feedingType?: BabyFeedingType | null
  allergyInfo?: string | null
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

/** 获取单个宝宝完整档案（含喂养方式、过敏史） */
export function getBabyProfile(babyId: string): Promise<BabyProfileView> {
  return get<BabyProfileView>(`/baby/${babyId}`)
}

/** 上传宝宝头像（multipart），返回 CDN 完整 URL */
export function uploadBabyAvatar(
  babyId: string,
  filePath: string,
): Promise<{ url: string }> {
  return uploadFile<{ url: string }>(`/baby/${babyId}/avatar`, filePath, 'file')
}

/** 编辑宝宝档案（仅 Owner） */
export function updateBabyProfile(
  babyId: string,
  data: UpdateBabyPayload,
): Promise<BabyProfileView> {
  return patch<BabyProfileView>(`/baby/${babyId}`, data)
}
