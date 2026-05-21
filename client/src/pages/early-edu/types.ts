/**
 * 早教页局部类型。
 */
import type { GameModule } from '../../api/education'

export type EarlyEduTabKey = 'weekly' | 'library' | 'mine'

export interface EarlyEduTabItem {
  key: EarlyEduTabKey
  label: string
}

export interface AgeRangeOption {
  key: string
  label: string
  minAgeMonth: number
  maxAgeMonth: number
}

export interface ModuleFilterOption {
  module: GameModule
  label: string
}
