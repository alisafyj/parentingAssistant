/**
 * 创建宝宝页静态资源与选项配置
 */
import type { BabyFeedingType, BabyGender } from '../../../api/baby'

export const CREATE_ASSET_DIR = '/assets/create'
export const MAX_ALLERGY_LENGTH = 100
export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const

export const CREATE_ASSETS = {
  elephant: `${CREATE_ASSET_DIR}/icon_elephant.png`,
  boy: `${CREATE_ASSET_DIR}/icon_boy.png`,
  girl: `${CREATE_ASSET_DIR}/icon_girl.png`,
  unknown: `${CREATE_ASSET_DIR}/icon_unknown_gender.png`,
  breast: `${CREATE_ASSET_DIR}/icon_breastfeeding.png`,
  formula: `${CREATE_ASSET_DIR}/icon_formula.png`,
  mixed: `${CREATE_ASSET_DIR}/icon_mixed_combo.png`,
} as const

export const GENDER_OPTIONS = [
  { value: 'male' as BabyGender, label: '男宝', icon: CREATE_ASSETS.boy },
  { value: 'female' as BabyGender, label: '女宝', icon: CREATE_ASSETS.girl },
  { value: 'undisclosed' as BabyGender, label: '暂不透露', icon: CREATE_ASSETS.unknown },
]

export const FEEDING_OPTIONS = [
  { value: 'breast' as BabyFeedingType, label: '母乳', icon: CREATE_ASSETS.breast },
  { value: 'formula' as BabyFeedingType, label: '配方奶', icon: CREATE_ASSETS.formula },
  { value: 'mixed' as BabyFeedingType, label: '混合喂养', icon: CREATE_ASSETS.mixed },
]
