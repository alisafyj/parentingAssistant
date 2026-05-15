/** 后端登录返回的 user 概要（与 Nest Auth 返回对齐） */
export interface UserInfo {
  id: string
  nickname?: string | null
  avatarUrl?: string | null
}

/**
 * 当前选中的宝宝及周龄缓存（可来自周龄接口或列表选中后写入）
 */
export interface CurrentBabyState {
  id: string
  name?: string
  gender?: 'male' | 'female' | 'undisclosed'
  weekNumber?: number
  dayInWeek?: number
  daysSinceBirth?: number
}
