/**
 * Tab 页跨页跳转意图：首页卡片点击后写入，目标 Tab 页 useDidShow 时消费。
 * 因 switchTab 无法携带 query，用本地存储传递 tab / 弹窗 / AI 预填等参数。
 */
import Taro from '@tarojs/taro'
import type { GrowthTabKey } from '../pages/growth/types'
import type { EarlyEduTabKey } from '../pages/early-edu/types'

const STORAGE_GROWTH_INTENT = 'xz_growth_tab_intent'
const STORAGE_EARLY_EDU_INTENT = 'xz_early_edu_tab_intent'
const STORAGE_AI_PROMPT = 'xz_ai_pending_prompt'

export interface GrowthTabIntent {
  tab: GrowthTabKey
  openModal?: 'feeding' | 'sleep' | 'growth'
}

export interface EarlyEduGameSearchIntent {
  /** 按标题关键字依次尝试匹配游戏 */
  keywords: string[]
  /** 关键字均未命中时按标题精确匹配 */
  fallbackTitle?: string
}

export interface EarlyEduTabIntent {
  tab: EarlyEduTabKey
  /** 直接打开指定游戏详情 */
  openGameId?: string
  /** 打开游戏库后按关键字匹配并弹出详情 */
  openGameSearch?: EarlyEduGameSearchIntent
}

export function setGrowthTabIntent(intent: GrowthTabIntent): void {
  Taro.setStorageSync(STORAGE_GROWTH_INTENT, JSON.stringify(intent))
}

export function consumeGrowthTabIntent(): GrowthTabIntent | null {
  try {
    const raw = Taro.getStorageSync(STORAGE_GROWTH_INTENT)
    if (!raw) {
      return null
    }
    Taro.removeStorageSync(STORAGE_GROWTH_INTENT)
    return JSON.parse(String(raw)) as GrowthTabIntent
  } catch {
    Taro.removeStorageSync(STORAGE_GROWTH_INTENT)
    return null
  }
}

export function setEarlyEduTabIntent(intent: EarlyEduTabIntent): void {
  Taro.setStorageSync(STORAGE_EARLY_EDU_INTENT, JSON.stringify(intent))
}

export function consumeEarlyEduTabIntent(): EarlyEduTabIntent | null {
  try {
    const raw = Taro.getStorageSync(STORAGE_EARLY_EDU_INTENT)
    if (!raw) {
      return null
    }
    Taro.removeStorageSync(STORAGE_EARLY_EDU_INTENT)
    return JSON.parse(String(raw)) as EarlyEduTabIntent
  } catch {
    Taro.removeStorageSync(STORAGE_EARLY_EDU_INTENT)
    return null
  }
}

export function setAiPendingPrompt(prompt: string): void {
  Taro.setStorageSync(STORAGE_AI_PROMPT, prompt)
}

export function consumeAiPendingPrompt(): string | null {
  const raw = Taro.getStorageSync(STORAGE_AI_PROMPT)
  if (!raw) {
    return null
  }
  Taro.removeStorageSync(STORAGE_AI_PROMPT)
  return String(raw)
}
