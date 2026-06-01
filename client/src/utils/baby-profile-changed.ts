/**
 * 宝宝档案模式切换（预产期 ↔ 已出生）事件，供各 Tab 页强制刷新数据。
 */
import Taro from '@tarojs/taro'
import { syncCustomTabBarLabels } from './custom-tab-bar'

const STORAGE_BABY_PROFILE_CHANGED = 'xz_baby_profile_changed'

export interface BabyProfileChangedPayload {
  babyId: string
  profileMode: 'born' | 'due'
  at: string
}

export function emitBabyProfileChanged(
  payload: Omit<BabyProfileChangedPayload, 'at'>,
): void {
  const full: BabyProfileChangedPayload = {
    ...payload,
    at: new Date().toISOString(),
  }
  Taro.setStorageSync(STORAGE_BABY_PROFILE_CHANGED, JSON.stringify(full))
  syncCustomTabBarLabels()
}

export function consumeBabyProfileChanged(): BabyProfileChangedPayload | null {
  try {
    const raw = Taro.getStorageSync(STORAGE_BABY_PROFILE_CHANGED)
    if (!raw) {
      return null
    }
    Taro.removeStorageSync(STORAGE_BABY_PROFILE_CHANGED)
    return JSON.parse(String(raw)) as BabyProfileChangedPayload
  } catch {
    Taro.removeStorageSync(STORAGE_BABY_PROFILE_CHANGED)
    return null
  }
}
