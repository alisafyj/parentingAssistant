/**
 * 首页数据加载、周龄/孕周切换、里程碑与语录交互
 */
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import {
  achieveMilestone,
  getHomeDashboard,
  isBornHomeDashboard,
  isDueHomeDashboard,
  refreshHomeQuote,
  type DueTodayActionType,
  type HomeDashboard,
  type TodayActionType,
} from '../../../api/home'
import { useAppContext } from '../../../context/AppContext'
import {
  approximateBirthDateFromDays,
  isDueProfileBaby,
} from '../../../utils/baby-profile-mode'
import { consumeBabyProfileChanged } from '../../../utils/baby-profile-changed'
import { pickValidPregnancyWeek } from '../../../utils/pregnancy-week-param'
import { setEarlyEduTabIntent } from '../../../utils/tab-navigation-intent'
import { resolveCurrentBaby } from '../../../utils/resolve-current-baby'
import {
  navigateFromDueTodayAction,
  navigateFromFaqAction,
  navigateFromTodayAction,
  navigateToBabyEdit,
  navigateToEducationGame,
  navigateToMilestones,
} from '../utils/home-navigation'

export interface UseHomePageResult {
  isGuest: boolean
  loading: boolean
  dashboard: HomeDashboard | null
  milestoneBurst: boolean
  loadDashboard: (weekNumber?: number, silent?: boolean) => Promise<void>
  handleWeekClick: (weekNumber: number, locked: boolean) => Promise<void>
  handleDueWeekClick: (pregnancyWeek: number, locked: boolean) => void
  navigateWeekDetail: () => void
  handleMilestoneAchieve: () => Promise<void>
  handleMilestoneCardClick: () => void
  handleFaqActionClick: (action: { text: string; type: string }) => void
  handleTodayActionClick: (type: TodayActionType, scheduleItemId?: string) => void
  handleDueTodayActionClick: (type: DueTodayActionType) => void
  handleRefreshQuote: () => Promise<void>
  navigateBabyEdit: () => void
  navigateHospitalBag: () => void
  navigateGame: () => void
  briefingVisible: boolean
  handleOpenBriefing: () => void
  handleCloseBriefing: () => void
}

export function useHomePage(): UseHomePageResult {
  const { currentBaby, setCurrentBaby, isGuest } = useAppContext()
  const [dashboard, setDashboard] = useState<HomeDashboard | null>(null)
  const [selectedWeek, setSelectedWeek] = useState<number | undefined>()
  const [selectedPregnancyWeek, setSelectedPregnancyWeek] = useState<
    number | undefined
  >()
  const [loading, setLoading] = useState(false)
  const [milestoneBurst, setMilestoneBurst] = useState(false)
  const [briefingVisible, setBriefingVisible] = useState(false)

  const syncCurrentBaby = useCallback(
    (data: HomeDashboard) => {
      if (isDueHomeDashboard(data)) {
        setCurrentBaby({
          id: data.baby.id,
          name: data.baby.name,
          gender: data.baby.gender,
          profileMode: 'due',
          birthDate: null,
          expectedDate: data.baby.expectedDate,
          daysUntilDue: data.baby.daysUntilDue,
          pregnancyWeek: data.baby.pregnancyWeek ?? undefined,
          dueAgeLabel: data.baby.ageLabel,
        })
        setSelectedPregnancyWeek(
          data.dueNav.find((item) => item.selected)?.pregnancyWeek ??
            data.baby.pregnancyWeek ??
            20,
        )
        return
      }

      setCurrentBaby({
        id: data.baby.id,
        name: data.baby.name,
        gender: data.baby.gender,
        profileMode: 'born',
        birthDate: approximateBirthDateFromDays(data.baby.daysSinceBirth),
        expectedDate: null,
        weekNumber: data.baby.weekNumber,
        dayInWeek: data.baby.dayInWeek,
        daysSinceBirth: data.baby.daysSinceBirth,
        daysUntilDue: null,
        pregnancyWeek: null,
        dueAgeLabel: null,
      })
      setSelectedWeek(data.baby.weekNumber)
    },
    [setCurrentBaby],
  )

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
        const resolved = await resolveCurrentBaby(currentBaby)
        if (!resolved) {
          void Taro.reLaunch({ url: '/pages/baby/create/index' })
          return
        }
        if (resolved.fallbackFromStale) {
          setCurrentBaby(resolved.state)
        }

        const isDue = isDueProfileBaby(resolved.baby)

        const data = await getHomeDashboard({
          babyId: resolved.baby.id,
          weekNumber: isDue ? undefined : weekNumber,
          pregnancyWeek: isDue
            ? pickValidPregnancyWeek(
                weekNumber,
                selectedPregnancyWeek,
                resolved.baby.pregnancyWeek,
              )
            : undefined,
        })
        setDashboard(data)
        syncCurrentBaby(data)
        if (isBornHomeDashboard(data)) {
          setSelectedWeek(weekNumber ?? data.baby.weekNumber)
        }
      } finally {
        if (!silent) {
          setLoading(false)
        }
      }
    },
    [currentBaby?.id, isGuest, selectedPregnancyWeek, setCurrentBaby, syncCurrentBaby],
  )

  useEffect(() => {
    setSelectedWeek(undefined)
    setSelectedPregnancyWeek(undefined)
  }, [currentBaby?.id])

  useDidShow(() => {
    const profileChanged = consumeBabyProfileChanged()
    if (profileChanged) {
      setSelectedWeek(undefined)
      setSelectedPregnancyWeek(undefined)
      void loadDashboard(undefined, false)
      return
    }
    const isDue = isDueProfileBaby(currentBaby)
    const weekArg = isDue ? selectedPregnancyWeek : selectedWeek
    void loadDashboard(weekArg, true)
  })

  usePullDownRefresh(() => {
    void loadDashboard(selectedWeek ?? selectedPregnancyWeek, true).finally(() => {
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

  function handleDueWeekClick(pregnancyWeek: number, locked: boolean): void {
    if (locked) {
      void Taro.showToast({
        title: '该孕周内容尚未解锁',
        icon: 'none',
      })
      return
    }
    const id = dashboard?.baby.id
    if (!id) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/prenatal/week-detail/index?babyId=${id}&week=${pregnancyWeek}`,
    })
  }

  function navigateWeekDetail(): void {
    const id = dashboard?.baby.id
    const week =
      (dashboard && isDueHomeDashboard(dashboard)
        ? dashboard.baby.pregnancyWeek
        : null) ?? selectedPregnancyWeek
    if (!id || !week) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/prenatal/week-detail/index?babyId=${id}&week=${week}`,
    })
  }

  async function handleMilestoneAchieve(): Promise<void> {
    if (!dashboard || !isBornHomeDashboard(dashboard)) {
      return
    }
    if (dashboard.milestoneCard.achieved) {
      navigateToMilestones(dashboard.milestoneCard.id)
      return
    }
    const result = await achieveMilestone(
      dashboard.baby.id,
      dashboard.milestoneCard.id,
    )
    if (result.achieved) {
      setDashboard({
        ...dashboard,
        milestoneCard: {
          ...dashboard.milestoneCard,
          achieved: true,
          achievedDate: result.achievedDate,
        },
        quote: { ...dashboard.quote, text: dashboard.milestoneCard.encouragement },
      })
      setMilestoneBurst(true)
      setTimeout(() => setMilestoneBurst(false), 900)
    }
  }

  function handleMilestoneCardClick(): void {
    if (!dashboard || !isBornHomeDashboard(dashboard)) {
      return
    }
    navigateToMilestones(dashboard.milestoneCard.id)
  }

  function handleFaqActionClick(action: { text: string; type: string }): void {
    if (!dashboard || !isBornHomeDashboard(dashboard)) {
      return
    }
    navigateFromFaqAction(action, dashboard.faqCard, dashboard.baby.id)
  }

  function handleTodayActionClick(
    type: TodayActionType,
    scheduleItemId?: string,
    gameId?: string,
  ): void {
    navigateFromTodayAction(type, dashboard?.baby.id, scheduleItemId, gameId)
  }

  function handleDueTodayActionClick(type: DueTodayActionType): void {
    navigateFromDueTodayAction(type, dashboard?.baby.id)
  }

  async function handleRefreshQuote(): Promise<void> {
    const mode =
      dashboard && isDueHomeDashboard(dashboard) ? 'due' : 'born'
    const quote = await refreshHomeQuote(mode)
    setDashboard((prev) => (prev ? { ...prev, quote } : prev))
  }

  function navigateBabyEdit(): void {
    if (!dashboard?.baby.id) {
      return
    }
    navigateToBabyEdit(dashboard.baby.id)
  }

  function navigateHospitalBag(): void {
    if (!dashboard?.baby.id) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/prenatal/hospital-bag/index?babyId=${dashboard.baby.id}`,
    })
  }

  function navigateGame(): void {
    if (dashboard && isBornHomeDashboard(dashboard) && dashboard.gameCard.id) {
      navigateToEducationGame(dashboard.gameCard.id)
      return
    }
    void Taro.switchTab({ url: '/pages/early-edu/index' })
  }

  function navigatePrenatalEdu(): void {
    const pregnancyWeek =
      dashboard && isDueHomeDashboard(dashboard)
        ? pickValidPregnancyWeek(
            selectedPregnancyWeek,
            dashboard.baby.pregnancyWeek,
            dashboard.prenatalEduSummary.pregnancyWeek,
          )
        : undefined
    setEarlyEduTabIntent({ tab: 'weekly', pregnancyWeek })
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
    handleDueWeekClick,
    navigateWeekDetail,
    handleMilestoneAchieve,
    handleMilestoneCardClick,
    handleFaqActionClick,
    handleTodayActionClick,
    handleDueTodayActionClick,
    handleRefreshQuote,
    navigateBabyEdit,
    navigateHospitalBag,
    navigateGame,
    navigatePrenatalEdu,
    briefingVisible,
    handleOpenBriefing,
    handleCloseBriefing,
  }
}
