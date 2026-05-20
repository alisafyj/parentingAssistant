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
  onClick?: () => void
}
