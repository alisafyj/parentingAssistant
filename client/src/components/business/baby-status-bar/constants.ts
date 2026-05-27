/**
 * 宝宝状态条资源路径与全局样式类名
 */
import type { BabyGender } from '../../../api/baby'

const CREATE_ASSET_DIR = '/assets/create'
export const BABY_STATUS_BAR_DEFAULT_BG = '/assets/home/home_top_bg.png'

export const BABY_STATUS_GENDER_ICON: Record<BabyGender, string | null> = {
  male: `${CREATE_ASSET_DIR}/icon_boy.png`,
  female: `${CREATE_ASSET_DIR}/icon_girl.png`,
  undisclosed: null,
}

/** 全局样式类名（见 baby-status-bar.scss，由 app.scss 引入） */
export const BABY_STATUS_BAR_CLASS = {
  hero: 'babyStatusBar-hero',
  heroBg: 'babyStatusBar-heroBg',
  heroContent: 'babyStatusBar-heroContent',
  babyInfo: 'babyStatusBar-babyInfo',
  genderIcon: 'babyStatusBar-genderIcon',
  babyStatus: 'babyStatusBar-babyStatus',
  birthDays: 'babyStatusBar-birthDays',
  birthDaysActive: 'babyStatusBar-birthDaysActive',
  birthDaysText: 'babyStatusBar-birthDaysText',
  birthArrow: 'babyStatusBar-birthArrow',
} as const
