import { View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import * as AuthApi from '../api/auth'
import type { WxLoginPayload } from '../api/auth'
import { getMediaConfig } from '../api/media'
import {
  STORAGE_CURRENT_BABY,
  STORAGE_FONT_SCALE,
  STORAGE_APP_ACCENT,
  STORAGE_MEDIA_CDN,
  STORAGE_USER_INFO,
} from '../constants/storage-keys'
import {
  applyAppAccent,
  readStoredAppAccent,
  syncCustomTabBarAccent,
  type AppAccent,
} from '../utils/app-accent'
import { syncCustomTabBarLabels } from '../utils/custom-tab-bar'
import type { CurrentBabyState, UserInfo } from '../types/user'
import {
  normalizeFontScale,
  type AppFontScale,
} from '../utils/font-scale'
import { mediaUrl, setMediaCdnBaseUrl } from '../utils/media-url'
import { resolveCurrentBaby } from '../utils/resolve-current-baby'
import {
  clearPersistedAuth,
  persistLoginSuccess,
  readAuthSnapshot,
  subscribeAuthSnapshot,
} from '../utils/token-sync'

export interface AppContextValue {
  accessToken: string
  refreshToken: string
  userInfo: UserInfo | null
  currentBaby: CurrentBabyState | null
  fontScale: AppFontScale
  appAccent: AppAccent
  mediaCdnBaseUrl: string
  isGuest: boolean
  resolveMediaUrl: (path: string | null | undefined) => string
  loginWithWeChat: (payload: WxLoginPayload) => Promise<void>
  logout: () => Promise<void>
  enterGuestMode: () => void
  setUserInfo: (u: UserInfo | null) => void
  setCurrentBaby: (b: CurrentBabyState | null) => void
  setFontScale: (scale: AppFontScale) => void
  setAppAccent: (accent: AppAccent) => void
  refreshCurrentBabyWeekAge: () => Promise<void>
}

const AppContext = createContext<AppContextValue | undefined>(undefined)

/**
 * 全局应用状态：Token、用户、当前宝宝及游客标记。
 * 与 Taro 本地缓存双向同步；无感刷新 Token 由 request + subscribeAuthSnapshot 回灌。
 */
export function AppProvider({ children }: PropsWithChildren) {
  const snap0 = readAuthSnapshot()
  const [accessToken, setAccessToken] = useState(snap0.accessToken)
  const [refreshToken, setRefreshToken] = useState(snap0.refreshToken)
  const [userInfo, setUserInfoState] = useState<UserInfo | null>(snap0.userInfo)
  const [currentBaby, setCurrentBabyState] = useState<CurrentBabyState | null>(
    snap0.currentBaby,
  )
  const [fontScale, setFontScaleState] = useState<AppFontScale>(() =>
    normalizeFontScale(Taro.getStorageSync(STORAGE_FONT_SCALE)),
  )
  const [appAccent, setAppAccentState] = useState<AppAccent>(() => readStoredAppAccent())
  const [isGuest, setIsGuest] = useState(snap0.isGuest)
  const [mediaCdnBaseUrl, setMediaCdnBaseUrlState] = useState(() => {
    const cached = Taro.getStorageSync(STORAGE_MEDIA_CDN) as string
    if (cached) {
      setMediaCdnBaseUrl(cached)
    } else if (process.env.TARO_APP_MEDIA_CDN) {
      setMediaCdnBaseUrl(process.env.TARO_APP_MEDIA_CDN)
    }
    return cached || process.env.TARO_APP_MEDIA_CDN || ''
  })

  useEffect(() => {
    void getMediaConfig()
      .then((config) => {
        if (!config.cdnBaseUrl) {
          return
        }
        setMediaCdnBaseUrl(config.cdnBaseUrl)
        setMediaCdnBaseUrlState(config.cdnBaseUrl)
        Taro.setStorageSync(STORAGE_MEDIA_CDN, config.cdnBaseUrl)
      })
      .catch(() => {
        /* 保留缓存或 env 兜底 */
      })
  }, [])

  const resolveMediaUrl = useCallback(
    (path: string | null | undefined) => mediaUrl(path),
    [mediaCdnBaseUrl],
  )

  useEffect(() => {
    return subscribeAuthSnapshot((snap) => {
      if (!snap) {
        setAccessToken('')
        setRefreshToken('')
        setUserInfoState(null)
        setCurrentBabyState(null)
        setIsGuest(true)
        return
      }
      setAccessToken(snap.accessToken)
      setRefreshToken(snap.refreshToken)
      setUserInfoState(snap.userInfo)
      setCurrentBabyState(snap.currentBaby)
      setIsGuest(snap.isGuest)
    })
  }, [])

  const setUserInfo = useCallback((u: UserInfo | null) => {
    setUserInfoState(u)
    if (u) {
      Taro.setStorageSync(STORAGE_USER_INFO, JSON.stringify(u))
    } else {
      Taro.removeStorageSync(STORAGE_USER_INFO)
    }
  }, [])

  const setCurrentBaby = useCallback((b: CurrentBabyState | null) => {
    setCurrentBabyState(b)
    if (b) {
      Taro.setStorageSync(STORAGE_CURRENT_BABY, JSON.stringify(b))
    } else {
      Taro.removeStorageSync(STORAGE_CURRENT_BABY)
    }
    syncCustomTabBarLabels()
  }, [])

  /** 登录态下校验本地 currentBaby，避免已删除宝宝 id 继续被各 Tab 使用 */
  useEffect(() => {
    if (isGuest || !accessToken) {
      return
    }
    let cancelled = false
    void resolveCurrentBaby(readAuthSnapshot().currentBaby)
      .then((resolved) => {
        if (cancelled || !resolved?.fallbackFromStale) {
          return
        }
        setCurrentBaby(resolved.state)
      })
      .catch(() => {
        /* 网络失败时保留本地缓存，由各页 load 时再兜底 */
      })
    return () => {
      cancelled = true
    }
  }, [accessToken, isGuest, setCurrentBaby])

  const setFontScale = useCallback((scale: AppFontScale) => {
    setFontScaleState(scale)
    Taro.setStorageSync(STORAGE_FONT_SCALE, scale)
  }, [])

  const setAppAccent = useCallback((accent: AppAccent) => {
    setAppAccentState(accent)
    applyAppAccent(accent)
  }, [])

  useEffect(() => {
    syncCustomTabBarAccent(appAccent)
  }, [appAccent])

  const loginWithWeChat = useCallback(async (payload: WxLoginPayload) => {
    const data = await AuthApi.wxLogin(payload)
    persistLoginSuccess(data)
  }, [])

  const logout = useCallback(async () => {
    const snap = readAuthSnapshot()
    try {
      await AuthApi.logoutRemote(
        snap.refreshToken || undefined,
      )
    } catch {
      /* 仍清本地 */
    }
    clearPersistedAuth()
  }, [])

  const enterGuestMode = useCallback(() => {
    clearPersistedAuth()
  }, [])

  const refreshCurrentBabyWeekAge = useCallback(async () => {
    const snap = readAuthSnapshot()
    const babyId = snap.currentBaby?.id
    if (!babyId) {
      return
    }
    const data = await AuthApi.getBabyWeekAge(babyId)
    const profileMode = data.profileMode ?? 'born'
    const next: CurrentBabyState = {
      ...(snap.currentBaby ?? { id: babyId }),
      id: data.babyId,
      profileMode,
      birthDate:
        profileMode === 'born'
          ? snap.currentBaby?.birthDate ?? undefined
          : snap.currentBaby?.birthDate ?? null,
      weekNumber: data.weekNumber,
      dayInWeek: data.dayInWeek,
      daysSinceBirth: data.daysSinceBirth,
      daysUntilDue:
        profileMode === 'due' ? data.daysUntilDue ?? snap.currentBaby?.daysUntilDue : null,
      pregnancyWeek:
        profileMode === 'due'
          ? ((data.pregnancyWeek != null && data.pregnancyWeek >= 1
              ? data.pregnancyWeek
              : data.weekNumber >= 1
                ? data.weekNumber
                : null) ?? snap.currentBaby?.pregnancyWeek)
          : null,
      dueAgeLabel: profileMode === 'due' ? data.dueAgeLabel ?? snap.currentBaby?.dueAgeLabel : null,
    }
    setCurrentBaby(next)
  }, [setCurrentBaby])

  const value = useMemo<AppContextValue>(
    () => ({
      accessToken,
      refreshToken,
      userInfo,
      currentBaby,
      fontScale,
      mediaCdnBaseUrl,
      isGuest,
      resolveMediaUrl,
      loginWithWeChat,
      logout,
      enterGuestMode,
      setUserInfo,
      setCurrentBaby,
      setFontScale,
      setAppAccent,
      refreshCurrentBabyWeekAge,
    }),
    [
      accessToken,
      refreshToken,
      userInfo,
      currentBaby,
      fontScale,
      mediaCdnBaseUrl,
      isGuest,
      resolveMediaUrl,
      loginWithWeChat,
      logout,
      enterGuestMode,
      setUserInfo,
      setCurrentBaby,
      setFontScale,
      setAppAccent,
      refreshCurrentBabyWeekAge,
    ],
  )

  return (
    <AppContext.Provider value={value}>
      <View className={`app-root app-accent-${appAccent}`}>{children}</View>
    </AppContext.Provider>
  )
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useAppContext 必须在 AppProvider 子树内使用')
  }
  return ctx
}
