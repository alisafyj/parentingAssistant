import Taro from '@tarojs/taro'
import {
  STORAGE_ACCESS_TOKEN,
  STORAGE_CURRENT_BABY,
  STORAGE_IS_GUEST,
  STORAGE_REFRESH_TOKEN,
  STORAGE_USER_INFO,
} from '../constants/storage-keys'
import type { CurrentBabyState, UserInfo } from '../types/user'

export interface PersistedAuthSnapshot {
  accessToken: string
  refreshToken: string
  userInfo: UserInfo | null
  currentBaby: CurrentBabyState | null
  isGuest: boolean
}

/** 登录接口 data 段（与后端 LoginResult 对齐） */
export interface LoginTokensPayload {
  accessToken: string
  refreshToken: string
  expiresIn: number
  user: UserInfo
}

type AuthListener = (snapshot: PersistedAuthSnapshot | null) => void

const listeners = new Set<AuthListener>()

/**
 * 订阅「Token 刷新成功 / 登出清空」等事件，供 AppContext 同步 React 状态。
 * request 层只依赖本模块，不直接 import Context，避免循环依赖。
 */
export function subscribeAuthSnapshot(cb: AuthListener): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function emit(snapshot: PersistedAuthSnapshot | null): void {
  listeners.forEach((fn) => {
    fn(snapshot)
  })
}

/** 登录成功：写入 Token + 用户信息，并通知 Context */
export function persistLoginSuccess(payload: LoginTokensPayload): void {
  Taro.setStorageSync(STORAGE_ACCESS_TOKEN, payload.accessToken)
  Taro.setStorageSync(STORAGE_REFRESH_TOKEN, payload.refreshToken)
  Taro.setStorageSync(STORAGE_USER_INFO, JSON.stringify(payload.user))
  Taro.setStorageSync(STORAGE_IS_GUEST, '0')
  emit(readAuthSnapshot())
}

/** 无感刷新：仅更新双 Token（user 信息不变），并通知 Context */
export function persistTokens(accessToken: string, refreshToken: string): void {
  Taro.setStorageSync(STORAGE_ACCESS_TOKEN, accessToken)
  Taro.setStorageSync(STORAGE_REFRESH_TOKEN, refreshToken)
  Taro.setStorageSync(STORAGE_IS_GUEST, '0')
  emit(readAuthSnapshot())
}

/** 读取当前本地快照（启动 / 刷新后对齐用） */
export function readAuthSnapshot(): PersistedAuthSnapshot {
  const accessToken = Taro.getStorageSync(STORAGE_ACCESS_TOKEN) as string | undefined
  const refreshToken = Taro.getStorageSync(STORAGE_REFRESH_TOKEN) as string | undefined
  const isGuestRaw = Taro.getStorageSync(STORAGE_IS_GUEST) as string | undefined
  const userJson = Taro.getStorageSync(STORAGE_USER_INFO) as string | undefined
  const babyJson = Taro.getStorageSync(STORAGE_CURRENT_BABY) as string | undefined

  let userInfo: UserInfo | null = null
  let currentBaby: CurrentBabyState | null = null
  try {
    userInfo = userJson ? (JSON.parse(userJson) as UserInfo) : null
  } catch {
    userInfo = null
  }
  try {
    currentBaby = babyJson ? (JSON.parse(babyJson) as CurrentBabyState) : null
  } catch {
    currentBaby = null
  }

  const isGuest =
    isGuestRaw === '1' ||
    isGuestRaw === 'true' ||
    !accessToken

  return {
    accessToken: accessToken ?? '',
    refreshToken: refreshToken ?? '',
    userInfo,
    currentBaby,
    isGuest,
  }
}

/**
 * 清空登录态（refresh 失败 / 主动登出），并通知 Context 重置 UI。
 * 不在这里做路由跳转，由调用方决定（request 内会 reLaunch 登录页）。
 */
export function clearPersistedAuth(): void {
  Taro.removeStorageSync(STORAGE_ACCESS_TOKEN)
  Taro.removeStorageSync(STORAGE_REFRESH_TOKEN)
  Taro.removeStorageSync(STORAGE_USER_INFO)
  Taro.removeStorageSync(STORAGE_CURRENT_BABY)
  Taro.setStorageSync(STORAGE_IS_GUEST, '1')
  emit(null)
}
