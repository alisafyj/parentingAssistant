/**
 * 应用主题色预设（本地持久化，影响 Tab 选中等主色）
 */
import Taro from '@tarojs/taro'
import { STORAGE_APP_ACCENT } from '../constants/storage-keys'

export type AppAccent = 'warm' | 'mint' | 'calm'

const ACCENT_TAB_COLOR: Record<AppAccent, string> = {
  warm: '#FF6B6B',
  mint: '#5EC9A8',
  calm: '#6B8CFF',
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

export function applyAppAccent(accent: AppAccent): void {
  Taro.setStorageSync(STORAGE_APP_ACCENT, accent)
  if (process.env.TARO_ENV === 'weapp') {
    try {
      void Taro.setTabBarStyle({ selectedColor: ACCENT_TAB_COLOR[accent] })
    } catch {
      /* 非 Tab 页可能失败，忽略 */
    }
  }
}

export function getAccentTabColor(accent: AppAccent): string {
  return ACCENT_TAB_COLOR[accent]
}
