/**
 * 宝宝状态条组件类型
 */
import type { BabyGender, BabyProfileMode } from '../../../api/baby'

export interface BabyStatusBarProps {
  name: string
  ageLabel: string
  gender?: BabyGender
  profileMode?: BabyProfileMode
  /** 出生后模式展示「出生第 X 天」 */
  daysSinceBirth?: number
  backgroundSrc?: string
  /** 右侧状态区文案（预产期模式如「待产包 ›」） */
  statusActionLabel?: string
  /** 右侧状态区点击 */
  onStatusActionClick?: () => void
  /** 仅出生后模式：「出生第 X 天 ›」区域 */
  onBirthDaysClick?: () => void
}
