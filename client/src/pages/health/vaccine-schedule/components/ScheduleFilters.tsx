/**
 * 进度表筛选：类型 Tab + 状态 Chip
 */
import { Text, View } from '@tarojs/components'
import type { ScheduleScopeTab, ScheduleStatusFilter } from '../types'
import styles from './ScheduleFilters.module.scss'

const SCOPE_TABS: Array<{ key: ScheduleScopeTab; label: string }> = [
  { key: 'all', label: '疫苗+儿保' },
  { key: 'vaccine', label: '疫苗' },
  { key: 'checkup', label: '儿保' },
]

const STATUS_FILTERS: Array<{ key: ScheduleStatusFilter; label: string }> = [
  { key: 'all', label: '不限状态' },
  { key: 'pending', label: '待完成' },
  { key: 'completed', label: '已完成' },
  { key: 'overdue', label: '逾期' },
  { key: 'skipped', label: '已跳过' },
]

export interface ScheduleFiltersProps {
  scopeTab: ScheduleScopeTab
  statusFilter: ScheduleStatusFilter
  onScopeChange: (tab: ScheduleScopeTab) => void
  onStatusChange: (filter: ScheduleStatusFilter) => void
}

export function ScheduleFilters({
  scopeTab,
  statusFilter,
  onScopeChange,
  onStatusChange,
}: ScheduleFiltersProps) {
  return (
    <View className={styles.wrap}>
      <View className={styles.scopeRow}>
        {SCOPE_TABS.map((tab) => (
          <Text
            key={tab.key}
            className={`${styles.scopeTab} ${scopeTab === tab.key ? styles.scopeTabActive : ''}`}
            onClick={() => onScopeChange(tab.key)}
          >
            {tab.label}
          </Text>
        ))}
      </View>
      <View className={styles.statusRow}>
        {STATUS_FILTERS.map((chip) => (
          <Text
            key={chip.key}
            className={`${styles.chip} ${statusFilter === chip.key ? styles.chipActive : ''}`}
            onClick={() => onStatusChange(chip.key)}
          >
            {chip.label}
          </Text>
        ))}
      </View>
    </View>
  )
}
