/**
 * 首页数据加载、周龄切换、里程碑与语录交互
 */
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useCallback, useState } from 'react'
import { listBabies } from '../../../api/baby'
import {
  achieveMilestone,
  getHomeDashboard,
  refreshHomeQuote,
  type HomeDashboard,
} from '../../../api/home'
import { useAppContext } from '../../../context/AppContext'

export interface UseHomePageResult {
  isGuest: boolean
  loading: boolean
  dashboard: HomeDashboard | null
  milestoneBurst: boolean
  loadDashboard: (weekNumber?: number, silent?: boolean) => Promise<void>
  handleWeekClick: (weekNumber: number, locked: boolean) => Promise<void>
  handleMilestoneAchieve: () => Promise<void>
  handleRefreshQuote: () => Promise<void>
  navigateGrowth: () => void
  navigateGame: () => void
  briefingVisible: boolean
  handleOpenBriefing: () => void
  handleCloseBriefing: () => void
}

export function useHomePage(): UseHomePageResult {
  const { currentBaby, setCurrentBaby, isGuest } = useAppContext()
  const [dashboard, setDashboard] = useState<HomeDashboard | null>(null)
  const [selectedWeek, setSelectedWeek] = useState<number | undefined>()
  const [loading, setLoading] = useState(false)
  const [milestoneBurst, setMilestoneBurst] = useState(false)
  const [briefingVisible, setBriefingVisible] = useState(false)

  const loadDashboard = useCallback(
    async (weekNumber?: number, silent = false) => {
      if (isGuest) {
        setDashboard(null)
        return
      }
      if (!silent) {
        setLoading(true)
      }
      try {
        let babyId = currentBaby?.id
        if (!babyId) {
          const babies = await listBabies()
          const first = babies[0]
          if (!first) {
            void Taro.reLaunch({ url: '/pages/baby/create/index' })
            return
          }
          babyId = first.id
          setCurrentBaby({ id: first.id, name: first.name, gender: first.gender })
        }

        const data = await getHomeDashboard({ babyId, weekNumber })
        setDashboard(data)
        setCurrentBaby({
          id: data.baby.id,
          name: data.baby.name,
          gender: data.baby.gender,
          weekNumber: data.baby.weekNumber,
          dayInWeek: data.baby.dayInWeek,
          daysSinceBirth: data.baby.daysSinceBirth,
        })
        setSelectedWeek(weekNumber ?? data.baby.weekNumber)
      } finally {
        if (!silent) {
          setLoading(false)
        }
      }
    },
    [currentBaby?.id, isGuest, setCurrentBaby],
  )

  useDidShow(() => {
    void loadDashboard(selectedWeek, true)
  })

  usePullDownRefresh(() => {
    void loadDashboard(selectedWeek, true).finally(() => {
      Taro.stopPullDownRefresh()
    })
  })

  async function handleWeekClick(weekNumber: number, locked: boolean): Promise<void> {
    if (locked) {
      void Taro.showToast({
        title: '随着宝宝长大逐步解锁',
        icon: 'none',
      })
      return
    }
    setSelectedWeek(weekNumber)
    await loadDashboard(weekNumber)
  }

  async function handleMilestoneAchieve(): Promise<void> {
    if (!dashboard || dashboard.milestoneCard.achieved) {
      return
    }
    const result = await achieveMilestone(
      dashboard.baby.id,
      dashboard.milestoneCard.id,
    )
    if (result.achieved) {
      setDashboard({
        ...dashboard,
        milestoneCard: { ...dashboard.milestoneCard, achieved: true },
        quote: { ...dashboard.quote, text: dashboard.milestoneCard.encouragement },
      })
      setMilestoneBurst(true)
      setTimeout(() => setMilestoneBurst(false), 900)
    }
  }

  async function handleRefreshQuote(): Promise<void> {
    const quote = await refreshHomeQuote()
    setDashboard((prev) => (prev ? { ...prev, quote } : prev))
  }

  function navigateGrowth(): void {
    void Taro.switchTab({ url: '/pages/growth/index' })
  }

  function navigateGame(): void {
    void Taro.switchTab({ url: '/pages/early-edu/index' })
  }

  function handleOpenBriefing(): void {
    setBriefingVisible(true)
  }

  function handleCloseBriefing(): void {
    setBriefingVisible(false)
  }

  return {
    isGuest,
    loading,
    dashboard,
    milestoneBurst,
    loadDashboard,
    handleWeekClick,
    handleMilestoneAchieve,
    handleRefreshQuote,
    navigateGrowth,
    navigateGame,
    briefingVisible,
    handleOpenBriefing,
    handleCloseBriefing,
  }
}
