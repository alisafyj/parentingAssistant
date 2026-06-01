/**
 * 早教页常量：Tab、筛选项与视觉文案。
 */
import type { BabyProfileMode } from '../../types/user'
import type { EarlyEduTabItem, AgeRangeOption, ModuleFilterOption } from './types'

export const EARLY_EDU_TABS_BORN: EarlyEduTabItem[] = [
  { key: 'weekly', label: '本周计划' },
  { key: 'library', label: '游戏库' },
  { key: 'mine', label: '我的计划' },
]

/** 预产期模式 Tab：仅胎教 + 新生儿照护预习（无「我的计划」） */
export const EARLY_EDU_TABS_DUE: EarlyEduTabItem[] = [
  { key: 'weekly', label: '本周胎教' },
  { key: 'library', label: '新生儿预习' },
]

export type PrenatalEduTypeFilter =
  | 'all'
  | 'music'
  | 'language'
  | 'interaction'
  | 'mindfulness'
  | 'prepare'
  | 'partner'

export const PRENATAL_EDU_TYPE_CHIPS: Array<{
  key: PrenatalEduTypeFilter
  label: string
}> = [
  { key: 'all', label: '全部' },
  { key: 'music', label: '音乐' },
  { key: 'language', label: '语言' },
  { key: 'interaction', label: '互动' },
  { key: 'mindfulness', label: '放松' },
  { key: 'prepare', label: '待产' },
  { key: 'partner', label: '伴侣' },
]

export const PRENATAL_EDU_TYPE_LABEL: Record<
  Exclude<PrenatalEduTypeFilter, 'all'>,
  string
> = {
  music: '音乐',
  language: '语言',
  interaction: '互动',
  mindfulness: '放松',
  prepare: '待产',
  partner: '伴侣',
}

/** 封面加载失败时的兜底 emoji */
export const PRENATAL_EDU_TYPE_EMOJI: Record<
  Exclude<PrenatalEduTypeFilter, 'all'>,
  string
> = {
  music: '🎵',
  language: '💬',
  interaction: '🤰',
  mindfulness: '🧘',
  prepare: '🎒',
  partner: '👪',
}

export function resolvePrenatalEduTypeEmoji(type: string | undefined): string {
  if (!type) {
    return '🤰'
  }
  return (
    PRENATAL_EDU_TYPE_EMOJI[type as keyof typeof PRENATAL_EDU_TYPE_EMOJI] ?? '🤰'
  )
}

/** @deprecated 使用 getEarlyEduTabs */
export const EARLY_EDU_TABS = EARLY_EDU_TABS_BORN

export function getEarlyEduTabs(
  profileMode: BabyProfileMode | undefined,
): EarlyEduTabItem[] {
  return profileMode === 'due' ? EARLY_EDU_TABS_DUE : EARLY_EDU_TABS_BORN
}

export const AGE_RANGE_OPTIONS: AgeRangeOption[] = [
  { key: '0-3', label: '0-3个月', minAgeMonth: 0, maxAgeMonth: 3 },
  { key: '4-6', label: '4-6个月', minAgeMonth: 4, maxAgeMonth: 6 },
  { key: '7-9', label: '7-9个月', minAgeMonth: 7, maxAgeMonth: 9 },
  { key: '10-12', label: '10-12个月', minAgeMonth: 10, maxAgeMonth: 12 },
  { key: '13-18', label: '13-18个月', minAgeMonth: 13, maxAgeMonth: 18 },
]

export const MODULE_FILTER_OPTIONS: ModuleFilterOption[] = [
  { module: 'gross_motor', label: '大运动' },
  { module: 'fine_motor', label: '精细运动' },
  { module: 'cognitive', label: '感官认知' },
  { module: 'language', label: '语言启蒙' },
  { module: 'social_emotional', label: '社交' },
]

export const MODULE_EMOJI: Record<string, string> = {
  gross_motor: '🏃',
  fine_motor: '✋',
  cognitive: '👁',
  language: '💬',
  social_emotional: '👪',
}

/** 周末活动槽位数（周六、周日） */
export const WEEKEND_SLOT_COUNT = 2

/** 自定义 TabBar 占用高度，弹窗底部留白避免遮挡 */
export const TAB_BAR_SAFE_HEIGHT = 'calc(120rpx + env(safe-area-inset-bottom))'

/** 顶栏背景（与首页 BabyStatusBar 默认图一致） */
export const EARLY_EDU_HEADER_BG = '/assets/home/home_top_bg.png'
