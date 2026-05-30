import { del, get, post } from '../utils/request'
import type { LoginTokensPayload } from '../utils/token-sync'

/** 微信登录入参：仅 code 即可；携带 encryptedData+iv 时可同步绑定手机号 */
export interface WxLoginPayload {
  code: string
  encryptedData?: string
  iv?: string
  nickname?: string
  avatarUrl?: string
}

export interface RefreshTokenPayload {
  refreshToken: string
}

/** 后端 auth/refresh 返回 data（无 user 字段） */
export interface RefreshTokenResult {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface BabyWeekAgeData {
  babyId: string
  profileMode?: 'born' | 'due'
  weekNumber: number
  dayInWeek: number
  daysSinceBirth: number
  daysUntilDue?: number | null
  pregnancyWeek?: number | null
  dueAgeLabel?: string | null
}

export async function wxLogin(
  data: WxLoginPayload,
): Promise<LoginTokensPayload> {
  return post<LoginTokensPayload>('/auth/login', data, { skipAuth: true })
}

export async function refreshToken(
  data: RefreshTokenPayload,
): Promise<RefreshTokenResult> {
  return post<RefreshTokenResult>('/auth/refresh', data, { skipAuth: true })
}

export async function logoutRemote(
  refreshTokenValue?: string,
): Promise<{ success: boolean }> {
  return post<{ success: boolean }>('/auth/logout', {
    refreshToken: refreshTokenValue,
  })
}

export async function deleteAccountRemote(): Promise<{ success: boolean }> {
  return del<{ success: boolean }>('/auth/account')
}

export async function getBabyWeekAge(
  babyId: string,
): Promise<BabyWeekAgeData> {
  return get<BabyWeekAgeData>(`/baby/${babyId}/week-age`)
}
