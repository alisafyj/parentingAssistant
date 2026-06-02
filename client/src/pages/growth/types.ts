/**
 * 成长页局部类型定义
 */
import type { FeedingRecordType, GrowthMetric, SleepQuality } from '../../api/growth'

export type GrowthTabKey = 'feeding' | 'sleep' | 'growth' | 'vaccine'

/** 预产期模式成长子 Tab */
export type PrenatalGrowthTabKey = 'fetal' | 'preview'

export type GrowthModalKey = 'feeding' | 'sleep' | 'growth' | null

/** 喂养弹窗模式：即时记录 vs 补录历史 */
export type FeedingModalMode = 'now' | 'backfill'

/** 母乳子模式：亲喂计时 / 瓶喂挤奶 */
export type BreastFeedMode = 'direct' | 'bottle'

/** 辅食来源：食物库选择 / 手动输入 */
export type SolidFoodSource = 'library' | 'custom'

export interface FeedingFormState {
  type: FeedingRecordType
  breastMode: BreastFeedMode
  date: string
  time: string
  endDate: string
  endTime: string
  amount: string
  solidFoodSource: SolidFoodSource
  foodItemId: string | null
  /** 从今日计划带入或用户确认同步的计划 ID */
  mealPlanId: string | null
  foodName: string
  spoons: string
  grams: string
  note: string
}

export interface SleepFormState {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  quality: SleepQuality
  note: string
}

export interface GrowthFormState {
  recordDate: string
  weightKg: string
  heightCm: string
  headCircumCm: string
  note: string
}

export interface GrowthPickerEvent {
  detail: {
    value: string | number | Array<string | number>
  }
}

export interface GrowthInputEvent {
  detail: {
    value: string
  }
}

export type { GrowthMetric }
