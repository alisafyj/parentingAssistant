/** 后端登录返回的 user 概要（与 Nest Auth 返回对齐） */
export interface UserInfo {
  id: string
  nickname?: string | null
  avatarUrl?: string | null
}

/**
 * 当前选中的宝宝及周龄缓存（可来自周龄接口或列表选中后写入）
 */
export type BabyProfileMode = 'born' | 'due'

export interface CurrentBabyState {
  id: string
  name?: string
  gender?: 'male' | 'female' | 'undisclosed'
  profileMode?: BabyProfileMode
  /** 有出生日期时一律按已出生模式展示 */
  birthDate?: string | null
  weekNumber?: number
  dayInWeek?: number
  daysSinceBirth?: number
  expectedDate?: string | null
  daysUntilDue?: number | null
  pregnancyWeek?: number | null
  dueAgeLabel?: string | null
}
