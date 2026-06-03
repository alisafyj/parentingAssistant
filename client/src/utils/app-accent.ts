/**
 * 应用主题色预设（本地持久化；自定义 TabBar 通过 getTabBar 同步，勿调用 setTabBarStyle）
 */
import Taro from '@tarojs/taro'
import { STORAGE_APP_ACCENT } from '../constants/storage-keys'

export type AppAccent = 'warm' | 'mint' | 'calm'

export const ACCENT_TAB_COLOR: Record<AppAccent, string> = {
  warm: '#f05f78',
  mint: '#5ec9a8',
  calm: '#6b8cff',
}

export function normalizeAppAccent(raw: unknown): AppAccent {
  if (raw === 'mint' || raw === 'calm') {
    return raw
  }
  return 'warm'
}

export function readStoredAppAccent(): AppAccent {
  return normalizeAppAccent(Taro.getStorageSync(STORAGE_APP_ACCENT))
}

/** 通知微信 custom-tab-bar 刷新选中色（避免 setTabBarStyle:fail custom Tabbar） */
export function syncCustomTabBarAccent(accent?: AppAccent): void {
  if (process.env.TARO_ENV !== 'weapp') {
    return
  }
  const color = ACCENT_TAB_COLOR[accent ?? readStoredAppAccent()]
  try {
    const pages = Taro.getCurrentPages()
    const page = pages[pages.length - 1] as
      | (Taro.PageInstance & {
          getTabBar?: () => { setData?: (data: Record<string, unknown>) => void }
        })
      | undefined
    const tabBar = page?.getTabBar?.()
    tabBar?.setData?.({ accentColor: color })
  } catch {
    /* 非 Tab 页或 TabBar 未挂载时忽略 */
  }
}

export function applyAppAccent(accent: AppAccent): void {
  Taro.setStorageSync(STORAGE_APP_ACCENT, accent)
  syncCustomTabBarAccent(accent)
}

export function getAccentTabColor(accent: AppAccent): string {
  return ACCENT_TAB_COLOR[accent]
}
