/**
 * 接种与儿保进度表：加载、筛选、状态更新
 */
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getHealthScheduleSummary,
  listHealthScheduleItems,
  updateHealthScheduleItem,
  type HealthScheduleItemView,
  type HealthScheduleSummaryView,
} from '../../../../api/health-schedule'
import type { ScheduleScopeTab, ScheduleStatusFilter } from '../types'
import {
  filterScheduleItems,
  groupItemsByMonth,
} from '../utils/schedule-helpers'

interface UseHealthSchedulePageOptions {
  babyId?: string
  highlightItemId?: string
}

export function useHealthSchedulePage(options: UseHealthSchedulePageOptions) {
  const { babyId, highlightItemId } = options

  const [items, setItems] = useState<HealthScheduleItemView[]>([])
  const [summary, setSummary] = useState<HealthScheduleSummaryView | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [scopeTab, setScopeTab] = useState<ScheduleScopeTab>('all')
  const [statusFilter, setStatusFilter] = useState<ScheduleStatusFilter>('all')
  const [activeItem, setActiveItem] = useState<HealthScheduleItemView | null>(null)
  const [scrollIntoView, setScrollIntoView] = useState('')

  const load = useCallback(async () => {
    if (!babyId) {
      setLoading(false)
      setItems([])
      setSummary(null)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      // 先拉列表再拉汇总，配合后端生成锁，避免并行首屏条数不全
      const list = await listHealthScheduleItems({ babyId })
      const sum = await getHealthScheduleSummary(babyId)
      setItems(list)
      setSummary(sum)
    } catch (error) {
      console.error(error)
      setLoadError('加载失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }, [babyId])

  const hasLoadedOnce = useRef(false)

  useEffect(() => {
    void load()
  }, [load])

  useDidShow(() => {
    if (hasLoadedOnce.current && babyId) {
      void load()
    }
    hasLoadedOnce.current = true
  })

  useEffect(() => {
    if (!highlightItemId || loading) {
      return
    }
    setScrollIntoView(`schedule-item-${highlightItemId}`)
    const timer = setTimeout(() => setScrollIntoView(''), 800)
    return () => clearTimeout(timer)
  }, [highlightItemId, loading, items.length])

  const filteredItems = useMemo(
    () => filterScheduleItems(items, scopeTab, statusFilter),
    [items, scopeTab, statusFilter],
  )

  const monthGroups = useMemo(
    () => groupItemsByMonth(filteredItems),
    [filteredItems],
  )

  const markCompleted = useCallback(
    async (item: HealthScheduleItemView, actualDate?: string) => {
      try {
        await updateHealthScheduleItem(item.id, {
          status: 'completed',
          actualDate: actualDate ?? new Date().toISOString().slice(0, 10),
        })
        void Taro.showToast({ title: '已记录', icon: 'success' })
        setActiveItem(null)
        await load()
      } catch {
        void Taro.showToast({ title: '保存失败，请检查网络', icon: 'none' })
      }
    },
    [load],
  )

  const markSkipped = useCallback(
    async (item: HealthScheduleItemView, reason: string) => {
      try {
        await updateHealthScheduleItem(item.id, {
          status: 'skipped',
          skipReason: reason,
        })
        void Taro.showToast({ title: '已跳过', icon: 'none' })
        setActiveItem(null)
        await load()
      } catch {
        void Taro.showToast({ title: '保存失败，请检查网络', icon: 'none' })
      }
    },
    [load],
  )

  const postponeItem = useCallback(
    async (item: HealthScheduleItemView, plannedDate: string) => {
      const today = new Date().toISOString().slice(0, 10)
      if (plannedDate < today) {
        void Taro.showToast({ title: '计划日不能早于今天', icon: 'none' })
        return
      }
      try {
        await updateHealthScheduleItem(item.id, {
          plannedDate,
        })
        void Taro.showToast({ title: '已调整计划日', icon: 'none' })
        setActiveItem(null)
        await load()
      } catch {
        void Taro.showToast({ title: '保存失败，请检查网络', icon: 'none' })
      }
    },
    [load],
  )

  const openReminders = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/mine/reminders/index' })
  }, [])

  return {
    babyId,
    items,
    summary,
    loading,
    loadError,
    scopeTab,
    setScopeTab,
    statusFilter,
    setStatusFilter,
    filteredItems,
    monthGroups,
    activeItem,
    setActiveItem,
    scrollIntoView,
    reload: load,
    markCompleted,
    markSkipped,
    postponeItem,
    openReminders,
  }
}
