/**
 * 宝宝档案编辑页常量
 */
import Taro from '@tarojs/taro'
import type { BabyFeedingType, BabyGender } from '../../../api/baby'
import { CREATE_ASSETS } from '../../baby/create/constants'

export const DEFAULT_AVATAR = '/assets/mine/profile_gender_female.png'
export const MAX_ALLERGY_LENGTH = 100

export const GENDER_OPTIONS: Array<{ label: string; value: BabyGender }> = [
  { label: '女宝', value: 'female' },
  { label: '男宝', value: 'male' },
  { label: '暂不透露', value: 'undisclosed' },
]

export const FEEDING_OPTIONS: Array<{
  label: string
  value: BabyFeedingType
  icon: string
}> = [
  { label: '母乳', value: 'breast', icon: CREATE_ASSETS.breast },
  { label: '配方奶', value: 'formula', icon: CREATE_ASSETS.formula },
  { label: '混合喂养', value: 'mixed', icon: CREATE_ASSETS.mixed },
]

export function todayYmd(): string {
  const date = new Date()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}
