/**
 * 早教周计划本地缓存：切换 Tab 回早教页时先展示缓存，后台再刷新。
 * 预产期模式按孕周分桶，避免首页选中孕周与缓存周不一致。
 */
import Taro from '@tarojs/taro'
import type { WeeklyPlanView } from '../../../api/education'
import { pickValidPregnancyWeek } from '../../../utils/pregnancy-week-param'

const CACHE_KEY_PREFIX = 'xz_early_edu_weekly_v1_'
/** 周计划缓存：胎教内容按孕周变化较慢，适当延长以减少 Tab 回切时的空白加载 */
const TTL_MS = 30 * 60 * 1000

interface WeeklyPlanCacheEntry {
  savedAt: number
  plan: WeeklyPlanView
}

function buildCacheStorageKey(
  babyId: string,
  pregnancyWeek?: number,
): string {
  const week = pickValidPregnancyWeek(pregnancyWeek)
  if (week != null) {
    return `${CACHE_KEY_PREFIX}${babyId}_due_w${week}`
  }
  return `${CACHE_KEY_PREFIX}${babyId}`
}

export function readWeeklyPlanCache(
  babyId: string,
  pregnancyWeek?: number,
): WeeklyPlanView | null {
  try {
    const raw = Taro.getStorageSync(buildCacheStorageKey(babyId, pregnancyWeek))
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

export function writeWeeklyPlanCache(
  babyId: string,
  plan: WeeklyPlanView,
  pregnancyWeek?: number,
): void {
  try {
    const week =
      plan.mode === 'due'
        ? pickValidPregnancyWeek(
            pregnancyWeek,
            plan.prenatalPlan?.pregnancyWeek,
            plan.baby.weekNumber,
          )
        : undefined
    const entry: WeeklyPlanCacheEntry = { savedAt: Date.now(), plan }
    Taro.setStorageSync(buildCacheStorageKey(babyId, week), JSON.stringify(entry))
  } catch {
    /* 存储失败不影响主流程 */
  }
}

export function clearWeeklyPlanCache(babyId?: string): void {
  try {
    if (babyId) {
      const info = Taro.getStorageInfoSync()
      for (const key of info.keys) {
        if (key.startsWith(`${CACHE_KEY_PREFIX}${babyId}`)) {
          Taro.removeStorageSync(key)
        }
      }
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
