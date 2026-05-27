/**
 * 排敏记录半屏抽屉（L1）：按食物聚合的尝试列表。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { useCallback, useEffect, useState } from 'react'
import {
  getSolidFoodTrialRecords,
  type SolidFoodTrialFilter,
  type SolidFoodTrialRecordsView,
} from '../../../../api/nutrition'
import styles from '../index.module.scss'
import { createGuestTrialRecords } from '../sample-solid-food'
import { TrialRecordCard } from './TrialRecordCard'

const FILTER_OPTIONS: Array<{ key: SolidFoodTrialFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'safe', label: '无异常' },
  { key: 'abnormal', label: '有异常' },
  { key: 'paused', label: '已暂停' },
]

export interface TrialRecordsDrawerProps {
  babyId?: string
  isGuest: boolean
  open: boolean
  refreshKey?: number
  onClose: () => void
  onSelectFood: (foodKey: string) => void
  onRequireLogin: () => boolean
}

export function TrialRecordsDrawer({
  babyId,
  isGuest,
  open,
  refreshKey = 0,
  onClose,
  onSelectFood,
  onRequireLogin,
}: TrialRecordsDrawerProps) {
  const [filter, setFilter] = useState<SolidFoodTrialFilter>('all')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<SolidFoodTrialRecordsView | null>(null)

  const loadRecords = useCallback(async () => {
    if (!open) {
      return
    }
    if (isGuest) {
      setData(createGuestTrialRecords(filter))
      return
    }
    setLoading(true)
    try {
      const result = await getSolidFoodTrialRecords({
        babyId,
        filter,
        pageSize: 50,
      })
      setData(result)
    } finally {
      setLoading(false)
    }
  }, [babyId, filter, isGuest, open])

  useEffect(() => {
    void loadRecords()
  }, [loadRecords, refreshKey])

  const handleSelectFilter = useCallback(
    (next: SolidFoodTrialFilter) => {
      if (isGuest && next !== 'all' && onRequireLogin()) {
        return
      }
      setFilter(next)
    },
    [isGuest, onRequireLogin],
  )

  if (!open) {
    return null
  }

  const summary = data?.summary
  const list = data?.list ?? []

  return (
    <View className={styles.drawerMask} catchMove onClick={onClose}>
      <View
        className={`${styles.drawer} ${styles.trialDrawer}`}
        catchMove
        onClick={(event) => event.stopPropagation()}
      >
        <View className={styles.drawerHandle} />
        <View className={styles.drawerHeader}>
          <View>
            <Text className={styles.drawerTitle}>排敏记录</Text>
            <Text className={styles.drawerSub}>
              {data?.baby.name ?? '宝宝'} · {data?.baby.ageLabel ?? '--'} · 共{' '}
              {summary?.totalFoodCount ?? 0} 种已尝试
            </Text>
          </View>
          <View className={styles.drawerClose} onClick={onClose}>
            <Text>×</Text>
          </View>
        </View>

        <ScrollView scrollX className={styles.trialFilterRow} enhanced showScrollbar={false}>
          <View className={styles.trialFilterInner}>
            {FILTER_OPTIONS.map((item) => (
              <View
                key={item.key}
                className={`${styles.trialFilterChip} ${
                  filter === item.key ? styles.trialFilterChipActive : ''
                }`}
                onClick={() => handleSelectFilter(item.key)}
              >
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <ScrollView scrollY className={styles.trialListScroll} enhanced showScrollbar={false}>
          {loading ? (
            <View className={styles.trialEmptyHint}>
              <Text>加载中…</Text>
            </View>
          ) : null}
          {!loading && list.length === 0 ? (
            <View className={styles.trialEmptyHint}>
              <Text>
                {filter === 'all'
                  ? '还没有排敏记录，完成今日打卡后会出现在这里'
                  : '没有符合条件的食物，试试其他筛选'}
              </Text>
            </View>
          ) : null}
          {!loading
            ? list.map((item) => (
                <TrialRecordCard key={item.foodKey} item={item} onClick={onSelectFood} />
              ))
            : null}
        </ScrollView>

        <Text className={styles.trialDisclaimer}>
          本工具仅提供健康科普信息，不构成医疗建议或诊断。
        </Text>
      </View>
    </View>
  )
}
