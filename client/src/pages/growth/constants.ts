/**
 * 成长页常量：静态资源路径、Tab、表单选项
 */
import type { FeedingRecordType } from '../../api/growth'
import type {
  BreastFeedMode,
  GrowthMetric,
  GrowthTabKey,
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

export const GROWTH_TAB_LIST: Array<{ key: GrowthTabKey; label: string }> = [
  { key: 'feeding', label: '喂养' },
  { key: 'sleep', label: '睡眠' },
  { key: 'growth', label: '生长' },
  { key: 'vaccine', label: '健康日程' },
]

/** 预产期模式成长 Tab */
export const PRENATAL_GROWTH_TAB_LIST: Array<{
  key: PrenatalGrowthTabKey
  label: string
}> = [
  { key: 'fetal', label: '胎儿生长' },
  { key: 'preview', label: '新生儿照护' },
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

export function resolveGrowthHeaderBg(tab: GrowthTabKey): string {
  if (tab === 'feeding') {
    return GROWTH_ASSETS.feedingBg
  }
  if (tab === 'sleep') {
    return GROWTH_ASSETS.sleepBg
  }
  if (tab === 'vaccine') {
    return GROWTH_ASSETS.growthBg
  }
  return GROWTH_ASSETS.growthBg
}
