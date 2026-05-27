/**
 * 宝宝状态条组件类型
 */
import type { BabyGender } from '../../../api/baby'

export interface BabyStatusBarProps {
  name: string
  ageLabel: string
  daysSinceBirth: number
  gender?: BabyGender
  backgroundSrc?: string
  /** 仅「出生第 X 天 ›」区域可点，用于跳转宝宝档案等 */
  onBirthDaysClick?: () => void
}
