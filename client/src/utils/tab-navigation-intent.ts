/**
 * Tab 页跨页跳转意图：首页卡片点击后写入，目标 Tab 页 useDidShow 时消费。
 */
import Taro from '@tarojs/taro'
import type {
  BornCareHealthTabKey,
  BornPrimarySegmentKey,
  GrowthTabKey,
  PrenatalCarePreviewTabKey,
  PrenatalPrimarySegmentKey,
  PrenatalGrowthTabKey,
} from '../pages/growth/types'
import type { EarlyEduTabKey } from '../pages/early-edu/types'

const STORAGE_GROWTH_INTENT = 'xz_growth_tab_intent'
const STORAGE_EARLY_EDU_INTENT = 'xz_early_edu_tab_intent'
const STORAGE_AI_PROMPT = 'xz_ai_pending_prompt'
const STORAGE_AI_SESSION = 'xz_ai_pending_session'

export interface GrowthTabIntent {
  /** 已出生：一级导航 */
  bornSegment?: BornPrimarySegmentKey
  /** 已出生 · 记录 */
  tab?: GrowthTabKey
  /** 已出生 · 照护与健康 */
  careHealthTab?: BornCareHealthTabKey
  /** 预产期：一级导航 */
  prenatalSegment?: PrenatalPrimarySegmentKey
  /** 预产期 · 二级 */
  prenatalTab?: PrenatalGrowthTabKey | PrenatalCarePreviewTabKey
  openModal?: 'feeding' | 'sleep' | 'growth'
}

export interface EarlyEduGameSearchIntent {
  keywords: string[]
  fallbackTitle?: string
}

export interface EarlyEduTabIntent {
  tab: EarlyEduTabKey
  /** 预产期模式：指定胎教孕周（1–40），与首页/孕周详情选中周对齐 */
  pregnancyWeek?: number
  openGameId?: string
  openGameSearch?: EarlyEduGameSearchIntent
}

export interface AiPendingPayload {
  prompt: string
  careTopicCode?: string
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

export function setAiPendingPrompt(prompt: string, careTopicCode?: string): void {
  const payload: AiPendingPayload = { prompt, careTopicCode }
  Taro.setStorageSync(STORAGE_AI_PROMPT, JSON.stringify(payload))
}

export function consumeAiPendingPrompt(): AiPendingPayload | null {
  try {
    const raw = Taro.getStorageSync(STORAGE_AI_PROMPT)
    if (!raw) {
      return null
    }
    Taro.removeStorageSync(STORAGE_AI_PROMPT)
    const parsed = JSON.parse(String(raw)) as AiPendingPayload | string
    if (typeof parsed === 'string') {
      return { prompt: parsed }
    }
    return parsed
  } catch {
    Taro.removeStorageSync(STORAGE_AI_PROMPT)
    return null
  }
}

/** 从历史记录等子页打开 Tab 页 AI 助手时写入，目标页 useDidShow 消费 */
export function setAiPendingSession(sessionId: string): void {
  Taro.setStorageSync(STORAGE_AI_SESSION, sessionId)
}

export function consumeAiPendingSession(): string | null {
  try {
    const raw = Taro.getStorageSync(STORAGE_AI_SESSION)
    if (!raw) {
      return null
    }
    Taro.removeStorageSync(STORAGE_AI_SESSION)
    return String(raw)
  } catch {
    Taro.removeStorageSync(STORAGE_AI_SESSION)
    return null
  }
}

/** 打开 AI Tab 并加载指定会话（Tab 页不可用 navigateTo 带参） */
export function navigateToAiSession(sessionId: string): void {
  setAiPendingSession(sessionId)
  void Taro.switchTab({ url: '/pages/ai-assistant/index' })
}
