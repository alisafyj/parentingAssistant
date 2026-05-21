/**
 * 早教页容器 Hook：统一管理 Tab、数据加载和写操作。
 */
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getEducationGameDetail,
  getMyPlan,
  getWeeklyPlan,
  interactEducationPlan,
  joinEducationPlan,
  listEducationGames,
  type GameDetailView,
  type GameListItemView,
  type GameModule,
  type PlanItemView,
  type WeeklyPlanView,
} from '../../../api/education'
import { useAppContext } from '../../../context/AppContext'
import type { EarlyEduTabKey } from '../types'
import { guessAgeRangeKey, resolveAgeRange } from '../utils/age-range'

export interface UseEarlyEduPageResult {
  activeTab: EarlyEduTabKey
  setActiveTab: (tab: EarlyEduTabKey) => void
  isGuest: boolean
  weeklyPlan: WeeklyPlanView | null
  libraryGames: GameListItemView[]
  myPlanItems: PlanItemView[]
  selectedAgeKey: string
  selectedModule?: GameModule
  keyword: string
  loading: boolean
  detail: GameDetailView | null
  feedbackPlan: PlanItemView | null
  setKeyword: (value: string) => void
  setSelectedAgeKey: (key: string) => void
  setSelectedModule: (module?: GameModule) => void
  openDetail: (gameId: string) => Promise<void>
  closeDetail: () => void
  requireLogin: () => void
  joinPlan: (plan: PlanItemView) => Promise<void>
  openFeedback: (plan: PlanItemView) => void
  closeFeedback: () => void
  submitFeedback: (payload: { emotion?: string; note?: string }) => Promise<void>
}

export function useEarlyEduPage(): UseEarlyEduPageResult {
  const { currentBaby, isGuest, setCurrentBaby } = useAppContext()
  const [activeTab, setActiveTab] = useState<EarlyEduTabKey>('weekly')
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanView | null>(null)
  const [libraryGames, setLibraryGames] = useState<GameListItemView[]>([])
  const [myPlanItems, setMyPlanItems] = useState<PlanItemView[]>([])
  const [selectedAgeKey, setSelectedAgeKey] = useState(() =>
    guessAgeRangeKey(currentBaby?.daysSinceBirth),
  )
  const [selectedModule, setSelectedModule] = useState<GameModule | undefined>()
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<GameDetailView | null>(null)
  const [feedbackPlan, setFeedbackPlan] = useState<PlanItemView | null>(null)

  const babyId = currentBaby?.id
  const decoratedLibraryGames = useMemo(() => {
    const joinedGameIds = new Set(
      (weeklyPlan?.plans ?? [])
        .filter((plan) => plan.status === 'joined' || plan.status === 'interacted')
        .map((plan) => plan.gameId)
        .filter((id): id is string => Boolean(id)),
    )
    return libraryGames.map((game) => ({
      ...game,
      isBookmarked: game.isBookmarked || joinedGameIds.has(game.id),
    }))
  }, [libraryGames, weeklyPlan?.plans])

  const loadWeeklyPlan = useCallback(async () => {
    if (isGuest) {
      setWeeklyPlan(null)
      return
    }
    const data = await getWeeklyPlan(babyId)
    setWeeklyPlan(data)
    setCurrentBaby({
      id: data.baby.id,
      name: data.baby.name,
      gender: data.baby.gender,
      weekNumber: data.baby.weekNumber,
      dayInWeek: data.baby.dayInWeek,
      daysSinceBirth: data.baby.daysSinceBirth,
    })
  }, [babyId, isGuest, setCurrentBaby])

  const loadLibrary = useCallback(async () => {
    const range = resolveAgeRange(selectedAgeKey)
    const data = await listEducationGames({
      babyId,
      minAgeMonth: range.minAgeMonth,
      maxAgeMonth: range.maxAgeMonth,
      module: selectedModule,
      keyword: keyword.trim() || undefined,
      page: 1,
      pageSize: 20,
    })
    setLibraryGames(data.list)
  }, [babyId, keyword, selectedAgeKey, selectedModule])

  const loadMyPlan = useCallback(async () => {
    if (isGuest) {
      setMyPlanItems([])
      return
    }
    const data = await getMyPlan({ babyId })
    setMyPlanItems(data.items)
  }, [babyId, isGuest])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      await Promise.all([loadWeeklyPlan(), loadLibrary(), loadMyPlan()])
    } finally {
      setLoading(false)
    }
  }, [loadLibrary, loadMyPlan, loadWeeklyPlan])

  useDidShow(() => {
    void loadAll()
  })

  useEffect(() => {
    void loadLibrary()
  }, [loadLibrary])

  const openDetail = useCallback(async (gameId: string) => {
    const data = await getEducationGameDetail(gameId)
    setDetail(data)
  }, [])

  const closeDetail = useCallback(() => {
    setDetail(null)
  }, [])

  const requireLogin = useCallback(() => {
    void Taro.showModal({
      title: '登录后制定专属游戏计划',
      content: '同步宝宝周龄后，可加入计划并记录「我们玩过啦」。',
      confirmText: '去登录',
      cancelText: '先看看',
      success: (res) => {
        if (res.confirm) {
          void Taro.reLaunch({ url: '/pages/welcome/index' })
        }
      },
    })
  }, [])

  const joinPlan = useCallback(
    async (plan: PlanItemView) => {
      if (isGuest) {
        requireLogin()
        return
      }
      await joinEducationPlan(plan.id)
      await Promise.all([loadWeeklyPlan(), loadMyPlan()])
      void Taro.showToast({ title: '已加入我的计划', icon: 'success' })
    },
    [isGuest, loadMyPlan, loadWeeklyPlan, requireLogin],
  )

  const openFeedback = useCallback(
    (plan: PlanItemView) => {
      if (isGuest) {
        requireLogin()
        return
      }
      setFeedbackPlan(plan)
    },
    [isGuest, requireLogin],
  )

  const closeFeedback = useCallback(() => {
    setFeedbackPlan(null)
  }, [])

  const submitFeedback = useCallback(
    async (payload: { emotion?: string; note?: string }) => {
      if (!feedbackPlan) {
        return
      }
      await interactEducationPlan(feedbackPlan.id, payload)
      setFeedbackPlan(null)
      await Promise.all([loadWeeklyPlan(), loadMyPlan()])
      void Taro.showToast({ title: '记录成功', icon: 'success' })
    },
    [feedbackPlan, loadMyPlan, loadWeeklyPlan],
  )

  return {
    activeTab,
    setActiveTab,
    isGuest,
    weeklyPlan,
    libraryGames: decoratedLibraryGames,
    myPlanItems,
    selectedAgeKey,
    selectedModule,
    keyword,
    loading,
    detail,
    feedbackPlan,
    setKeyword,
    setSelectedAgeKey,
    setSelectedModule,
    openDetail,
    closeDetail,
    requireLogin,
    joinPlan,
    openFeedback,
    closeFeedback,
    submitFeedback,
  }
}
