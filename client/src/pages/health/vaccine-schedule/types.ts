/**
 * 接种与儿保进度表页面局部类型
 */
import type { HealthScheduleType } from '../../../api/health-schedule'

export type ScheduleScopeTab = 'all' | HealthScheduleType

export type ScheduleStatusFilter =
  | 'all'
  | 'pending'
  | 'completed'
  | 'overdue'
  | 'skipped'

export interface ScheduleMonthGroup {
  monthKey: string
  monthLabel: string
  items: import('../../../api/health-schedule').HealthScheduleItemView[]
}
