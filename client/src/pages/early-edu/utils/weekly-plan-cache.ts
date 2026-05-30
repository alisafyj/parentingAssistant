/**
 * 早教周计划本地缓存：切换 Tab 回早教页时先展示缓存，后台再刷新。
 */
import Taro from '@tarojs/taro'
import type { WeeklyPlanView } from '../../../api/education'

const CACHE_KEY_PREFIX = 'xz_early_edu_weekly_v1_'
const TTL_MS = 5 * 60 * 1000

interface WeeklyPlanCacheEntry {
  savedAt: number
  plan: WeeklyPlanView
}

export function readWeeklyPlanCache(babyId: string): WeeklyPlanView | null {
  try {
    const raw = Taro.getStorageSync(`${CACHE_KEY_PREFIX}${babyId}`)
    if (!raw) {
      return null
    }
    const entry = JSON.parse(String(raw)) as WeeklyPlanCacheEntry
    if (!entry?.plan || Date.now() - entry.savedAt > TTL_MS) {
      return null
    }
    return entry.plan
  } catch {
    return null
  }
}

export function writeWeeklyPlanCache(babyId: string, plan: WeeklyPlanView): void {
  try {
    const entry: WeeklyPlanCacheEntry = { savedAt: Date.now(), plan }
    Taro.setStorageSync(`${CACHE_KEY_PREFIX}${babyId}`, JSON.stringify(entry))
  } catch {
    /* 存储失败不影响主流程 */
  }
}

export function clearWeeklyPlanCache(babyId?: string): void {
  try {
    if (babyId) {
      Taro.removeStorageSync(`${CACHE_KEY_PREFIX}${babyId}`)
      return
    }
    const info = Taro.getStorageInfoSync()
    for (const key of info.keys) {
      if (key.startsWith(CACHE_KEY_PREFIX)) {
        Taro.removeStorageSync(key)
      }
    }
  } catch {
    /* ignore */
  }
}
