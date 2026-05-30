/**
 * 早教页容器 Hook：统一管理 Tab、数据加载和写操作。
 * 预产期与已出生模式数据隔离，多宝宝切换时立即清空旧态。
 */
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getEducationGameDetail,
  getMyPlan,
  getWeeklyPlan,
  interactEducationPlan,
  joinEducationPlan,
  leaveEducationPlan,
  listEducationGames,
  type GameDetailView,
  type GameListItemView,
  type GameModule,
  type PlanItemView,
  type WeeklyPlanView,
} from '../../../api/education'
import { useAppContext } from '../../../context/AppContext'
import type { BabyProfileMode } from '../../../types/user'
import type { EarlyEduTabKey } from '../types'
import { guessAgeRangeKey, resolveAgeRange } from '../utils/age-range'
import { buildWeekCalendarDays, toYmd } from '../utils/week-calendar'
import { consumeBabyProfileChanged } from '../../../utils/baby-profile-changed'
import { consumeEarlyEduTabIntent } from '../../../utils/tab-navigation-intent'

export interface UseEarlyEduPageResult {
  profileMode: BabyProfileMode
  activeTab: EarlyEduTabKey
  setActiveTab: (tab: EarlyEduTabKey) => void
  isGuest: boolean
  weeklyPlan: WeeklyPlanView | null
  libraryGames: GameListItemView[]
  libraryPreviewNotice: string | null
  myPlanItems: PlanItemView[]
  myPlanDueEmpty: { title: string; content: string; actionText: string } | null
  myPlanSelectedDate: string
  myPlanCalendarDays: ReturnType<typeof buildWeekCalendarDays>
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
  leavePlan: (plan: PlanItemView) => Promise<void>
  selectMyPlanDate: (ymd: string) => void
  openFeedback: (plan: PlanItemView) => void
  closeFeedback: () => void
  submitFeedback: (payload: { emotion?: string; note?: string }) => Promise<void>
}

function syncBabyFromWeeklyPlan(
  data: WeeklyPlanView,
  setCurrentBaby: ReturnType<typeof useAppContext>['setCurrentBaby'],
): void {
  const mode = data.mode === 'due' ? 'due' : 'born'
  setCurrentBaby({
    id: data.baby.id,
    name: data.baby.name,
    gender: data.baby.gender,
    profileMode: mode,
    weekNumber: data.baby.weekNumber,
    dayInWeek: data.baby.dayInWeek,
    daysSinceBirth: data.baby.daysSinceBirth,
    dueAgeLabel: mode === 'due' ? data.baby.ageLabel : undefined,
    pregnancyWeek: mode === 'due' ? data.baby.weekNumber : undefined,
  })
}

export function useEarlyEduPage(): UseEarlyEduPageResult {
  const { currentBaby, isGuest, setCurrentBaby } = useAppContext()
  const [activeTab, setActiveTab] = useState<EarlyEduTabKey>('weekly')
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanView | null>(null)
  const [libraryGames, setLibraryGames] = useState<GameListItemView[]>([])
  const [libraryPreviewNotice, setLibraryPreviewNotice] = useState<string | null>(
    null,
  )
  const [myPlanItems, setMyPlanItems] = useState<PlanItemView[]>([])
  const [myPlanDueEmpty, setMyPlanDueEmpty] = useState<{
    title: string
    content: string
    actionText: string
  } | null>(null)
  const [selectedAgeKey, setSelectedAgeKey] = useState(() =>
    guessAgeRangeKey(currentBaby?.daysSinceBirth),
  )
  const [selectedModule, setSelectedModule] = useState<GameModule | undefined>()
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<GameDetailView | null>(null)
  const [feedbackPlan, setFeedbackPlan] = useState<PlanItemView | null>(null)
  const [myPlanSelectedDate, setMyPlanSelectedDate] = useState(() => toYmd(new Date()))
  const loadGenerationRef = useRef(0)

  const babyId = currentBaby?.id

  const profileMode: BabyProfileMode = useMemo(() => {
    if (weeklyPlan?.mode === 'due') {
      return 'due'
    }
    if (weeklyPlan?.mode === 'born') {
      return 'born'
    }
    return currentBaby?.profileMode ?? 'born'
  }, [currentBaby?.profileMode, weeklyPlan?.mode])

  const myPlanCalendarDays = useMemo(
    () => buildWeekCalendarDays(myPlanSelectedDate),
    [myPlanSelectedDate],
  )

  const resetEduState = useCallback(() => {
    loadGenerationRef.current += 1
    setWeeklyPlan(null)
    setLibraryGames([])
    setLibraryPreviewNotice(null)
    setMyPlanItems([])
    setMyPlanDueEmpty(null)
    setDetail(null)
    setFeedbackPlan(null)
    setActiveTab('weekly')
  }, [])

  useEffect(() => {
    resetEduState()
    if (currentBaby?.profileMode === 'due') {
      setSelectedAgeKey('0-3')
    } else {
      setSelectedAgeKey(guessAgeRangeKey(currentBaby?.daysSinceBirth))
    }
  }, [babyId, currentBaby?.daysSinceBirth, currentBaby?.profileMode, resetEduState])

  const decoratedLibraryGames = useMemo(() => {
    if (profileMode === 'due') {
      return libraryGames.map((game) => ({
        ...game,
        isBookmarked: false,
        previewOnly: true,
      }))
    }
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
  }, [libraryGames, profileMode, weeklyPlan?.plans])

  const loadLibrary = useCallback(
    async (targetBabyId: string | undefined, mode: BabyProfileMode) => {
      const range = resolveAgeRange(
        mode === 'due' ? '0-3' : selectedAgeKey,
      )
      const data = await listEducationGames({
        babyId: targetBabyId,
        minAgeMonth: range.minAgeMonth,
        maxAgeMonth: range.maxAgeMonth,
        module: selectedModule,
        keyword: keyword.trim() || undefined,
        page: 1,
        pageSize: 20,
      })
      return data
    },
    [keyword, selectedAgeKey, selectedModule],
  )

  const loadMyPlan = useCallback(async (targetBabyId: string | undefined) => {
    const data = await getMyPlan({ babyId: targetBabyId, date: myPlanSelectedDate })
    return data
  }, [myPlanSelectedDate])

  const loadAll = useCallback(async () => {
    if (isGuest) {
      return
    }
    const generation = ++loadGenerationRef.current
    setLoading(true)
    try {
      const planData = await getWeeklyPlan(babyId)
      if (generation !== loadGenerationRef.current) {
        return
      }

      setWeeklyPlan(planData)
      syncBabyFromWeeklyPlan(planData, setCurrentBaby)

      const mode = planData.mode === 'due' ? 'due' : 'born'

      if (mode === 'due') {
        setMyPlanItems([])
        setMyPlanDueEmpty({
          title: '出生后再制定游戏计划',
          content:
            '预产期模式下仅提供胎教阅读与出生后游戏预习；填写宝宝生日后，可生成本周计划并加入「我的计划」。',
          actionText: '去看本周胎教',
        })
        const library = await loadLibrary(babyId, 'due')
        if (generation !== loadGenerationRef.current) {
          return
        }
        setLibraryGames(library.list)
        setLibraryPreviewNotice(library.previewNotice ?? null)
        return
      }

      setMyPlanDueEmpty(null)
      const [library, myPlan] = await Promise.all([
        loadLibrary(babyId, 'born'),
        loadMyPlan(babyId),
      ])
      if (generation !== loadGenerationRef.current) {
        return
      }
      setLibraryGames(library.list)
      setLibraryPreviewNotice(library.previewNotice ?? null)
      if (myPlan.mode === 'due') {
        setMyPlanItems([])
        setMyPlanDueEmpty(myPlan.emptyState ?? null)
      } else {
        setMyPlanItems(myPlan.items)
        setMyPlanDueEmpty(null)
      }
    } finally {
      if (generation === loadGenerationRef.current) {
        setLoading(false)
      }
    }
  }, [babyId, isGuest, loadLibrary, loadMyPlan, setCurrentBaby])

  useDidShow(() => {
    if (consumeBabyProfileChanged()) {
      resetEduState()
    }
    const intent = consumeEarlyEduTabIntent()
    if (intent?.tab) {
      setActiveTab(intent.tab)
    }
    void loadAll()
  })

  useEffect(() => {
    if (isGuest || !babyId) {
      return
    }
    void loadAll()
  }, [babyId, isGuest, loadAll])

  useEffect(() => {
    if (isGuest || profileMode === 'due') {
      return
    }
    const generation = ++loadGenerationRef.current
    void (async () => {
      try {
        const library = await loadLibrary(babyId, 'born')
        if (generation !== loadGenerationRef.current) {
          return
        }
        setLibraryGames(library.list)
        setLibraryPreviewNotice(library.previewNotice ?? null)
      } catch {
        /* 筛选变更失败时保留上一屏 */
      }
    })()
  }, [babyId, isGuest, loadLibrary, profileMode])

  useEffect(() => {
    if (isGuest || profileMode === 'due') {
      return
    }
    const generation = ++loadGenerationRef.current
    void (async () => {
      try {
        const myPlan = await loadMyPlan(babyId)
        if (generation !== loadGenerationRef.current) {
          return
        }
        setMyPlanItems(myPlan.items)
        setMyPlanDueEmpty(myPlan.emptyState ?? null)
      } catch {
        /* 日期切换失败时保留上一屏 */
      }
    })()
  }, [babyId, isGuest, loadMyPlan, profileMode])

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

  const selectMyPlanDate = useCallback((ymd: string) => {
    setMyPlanSelectedDate(ymd)
  }, [])

  const joinPlan = useCallback(
    async (plan: PlanItemView) => {
      if (profileMode === 'due') {
        void Taro.showToast({
          title: '宝宝出生后再加入计划',
          icon: 'none',
        })
        return
      }
      if (isGuest) {
        requireLogin()
        return
      }
      await joinEducationPlan(plan.id)
      await loadAll()
      void Taro.showToast({ title: '已加入我的计划', icon: 'success' })
    },
    [isGuest, loadAll, profileMode, requireLogin],
  )

  const leavePlan = useCallback(
    async (plan: PlanItemView) => {
      if (profileMode === 'due') {
        return
      }
      if (isGuest) {
        requireLogin()
        return
      }
      const confirm = await Taro.showModal({
        title: '取消加入',
        content: '取消后该游戏将从「我的计划」移除，可稍后在本周计划中重新加入。',
        confirmText: '取消加入',
        cancelText: '保留',
      })
      if (!confirm.confirm) {
        return
      }
      await leaveEducationPlan(plan.id)
      await loadAll()
      void Taro.showToast({ title: '已取消加入', icon: 'none' })
    },
    [isGuest, loadAll, profileMode, requireLogin],
  )

  const openFeedback = useCallback(
    (plan: PlanItemView) => {
      if (profileMode === 'due') {
        return
      }
      if (isGuest) {
        requireLogin()
        return
      }
      setFeedbackPlan(plan)
    },
    [isGuest, profileMode, requireLogin],
  )

  const closeFeedback = useCallback(() => {
    setFeedbackPlan(null)
  }, [])

  const submitFeedback = useCallback(
    async (payload: { emotion?: string; note?: string }) => {
      if (!feedbackPlan || profileMode === 'due') {
        return
      }
      await interactEducationPlan(feedbackPlan.id, payload)
      setFeedbackPlan(null)
      await loadAll()
      void Taro.showToast({ title: '记录成功', icon: 'success' })
    },
    [feedbackPlan, loadAll, profileMode],
  )

  return {
    profileMode,
    activeTab,
    setActiveTab,
    isGuest,
    weeklyPlan,
    libraryGames: decoratedLibraryGames,
    libraryPreviewNotice,
    myPlanItems,
    myPlanDueEmpty,
    myPlanSelectedDate,
    myPlanCalendarDays,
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
    leavePlan,
    selectMyPlanDate,
    openFeedback,
    closeFeedback,
    submitFeedback,
  }
}
