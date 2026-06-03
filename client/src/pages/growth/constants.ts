/**
 * 成长页常量：静态资源路径、Tab、表单选项
 */
import type { FeedingRecordType } from '../../api/growth'
import type {
  BornCareHealthTabKey,
  BornPrimarySegmentKey,
  BreastFeedMode,
  GrowthMetric,
  GrowthTabKey,
  PrenatalCarePreviewTabKey,
  PrenatalPrimarySegmentKey,
  PrenatalGrowthTabKey,
} from './types'

/** 成长页静态资源（构建时 copy 至 dist/assets/growth） */
export const GROWTH_ASSET_DIR = '/assets/growth'

export const GROWTH_ASSETS = {
  feedingBg: `${GROWTH_ASSET_DIR}/feeding_top_bg.png`,
  sleepBg: `${GROWTH_ASSET_DIR}/sleep_top_bg.png`,
  growthBg: `${GROWTH_ASSET_DIR}/growth_top_bg.png`,
  feedingRecord: `${GROWTH_ASSET_DIR}/feeding_record_button_icon.png`,
  totalMilk: `${GROWTH_ASSET_DIR}/total_milk_drop_icon.png`,
  breastfeeding: `${GROWTH_ASSET_DIR}/breastfeeding_mother_icon.png`,
  formula: `${GROWTH_ASSET_DIR}/formula_bottle_blue_icon.png`,
  solid: `${GROWTH_ASSET_DIR}/solid_food_bowl_icon.png`,
  startSleep: `${GROWTH_ASSET_DIR}/sleep_start_button_icon.png`,
  sleepPattern: `${GROWTH_ASSET_DIR}/sleep_pattern_grid_icon.png`,
  sleepHistory: `${GROWTH_ASSET_DIR}/sleep_history_icon.png`,
  totalSleep: `${GROWTH_ASSET_DIR}/total_sleep_blue_icon.png`,
  nightSleep: `${GROWTH_ASSET_DIR}/night_sleep_purple_icon.png`,
  nap: `${GROWTH_ASSET_DIR}/nap_green_icon.png`,
  height: `${GROWTH_ASSET_DIR}/growth_height_icon.png`,
  head: `${GROWTH_ASSET_DIR}/growth_head_icon.png`,
  weight: `${GROWTH_ASSET_DIR}/nap_green_icon.png`,
  milestoneTree: `${GROWTH_ASSET_DIR}/milestone_tree_illustration.png`,
} as const

/** 已出生 · 一级导航 */
export const BORN_PRIMARY_SEGMENTS: Array<{
  key: BornPrimarySegmentKey
  label: string
}> = [
  { key: 'record', label: '记录' },
  { key: 'careHealth', label: '照护与健康' },
]

/** 已出生 · 记录 二级 */
export const BORN_RECORD_TAB_LIST: Array<{ key: GrowthTabKey; label: string }> = [
  { key: 'feeding', label: '喂养' },
  { key: 'sleep', label: '睡眠' },
  { key: 'growth', label: '生长' },
]

/** 已出生 · 照护与健康 二级 */
export const BORN_CARE_HEALTH_TAB_LIST: Array<{
  key: BornCareHealthTabKey
  label: string
}> = [
  { key: 'care', label: '照护指南' },
  { key: 'vaccine', label: '健康日程' },
]

/** @deprecated 使用 BORN_RECORD_TAB_LIST + BORN_CARE_HEALTH_TAB_LIST */
export const GROWTH_TAB_LIST = [
  ...BORN_RECORD_TAB_LIST,
  { key: 'vaccine' as GrowthTabKey, label: '健康日程' },
]

/** 预产期 · 一级 */
export const PRENATAL_PRIMARY_SEGMENTS: Array<{
  key: PrenatalPrimarySegmentKey
  label: string
}> = [
  { key: 'record', label: '孕期记录' },
  { key: 'carePreview', label: '护理与预习' },
]

export const PRENATAL_RECORD_TAB_LIST: Array<{
  key: PrenatalGrowthTabKey
  label: string
}> = [{ key: 'fetal', label: '胎儿生长' }]

export const PRENATAL_CARE_PREVIEW_TAB_LIST: Array<{
  key: PrenatalCarePreviewTabKey
  label: string
}> = [
  { key: 'maternal', label: '孕期护理' },
  { key: 'preview', label: '宝宝预习' },
]

/** @deprecated */
export const PRENATAL_GROWTH_TAB_LIST = [
  ...PRENATAL_RECORD_TAB_LIST,
  ...PRENATAL_CARE_PREVIEW_TAB_LIST,
]

export const BREAST_FEED_MODE_OPTIONS: Array<{ mode: BreastFeedMode; label: string }> = [
  { mode: 'direct', label: '亲喂' },
  { mode: 'bottle', label: '瓶喂' },
]

export const FEEDING_TYPE_OPTIONS: Array<{
  type: FeedingRecordType
  label: string
  icon: string
}> = [
  { type: 'breast', label: '母乳', icon: GROWTH_ASSETS.breastfeeding },
  { type: 'formula', label: '配方奶', icon: GROWTH_ASSETS.formula },
  { type: 'solid', label: '辅食', icon: GROWTH_ASSETS.solid },
]

export const GROWTH_METRIC_OPTIONS: Array<{
  key: GrowthMetric
  title: string
  unit: string
  color: string
}> = [
  { key: 'weightKg', title: '体重', unit: 'kg', color: '#30bfa0' },
  { key: 'heightCm', title: '身长', unit: 'cm', color: '#5b9ee6' },
  { key: 'headCircumCm', title: '头围', unit: 'cm', color: '#8d70d6' },
]

export function resolveGrowthHeaderBg(
  mode: 'born' | 'prenatal',
  bornSegment: BornPrimarySegmentKey,
  recordTab: GrowthTabKey,
): string {
  if (mode === 'prenatal') {
    return GROWTH_ASSETS.growthBg
  }
  if (bornSegment === 'careHealth') {
    return GROWTH_ASSETS.growthBg
  }
  if (recordTab === 'feeding') {
    return GROWTH_ASSETS.feedingBg
  }
  if (recordTab === 'sleep') {
    return GROWTH_ASSETS.sleepBg
  }
  return GROWTH_ASSETS.growthBg
}
