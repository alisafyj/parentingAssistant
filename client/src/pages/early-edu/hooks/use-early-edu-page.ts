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
import {
  clearWeeklyPlanCache,
  readWeeklyPlanCache,
  writeWeeklyPlanCache,
} from '../utils/weekly-plan-cache'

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
  setCurrentBaby((prev) => {
    // 避免周计划误返回出生后数据时，把首页已确认的预产期档案覆盖掉
    if (prev?.profileMode === 'due' && mode === 'born') {
      return prev
    }
    return {
      id: data.baby.id,
      name: data.baby.name,
      gender: data.baby.gender,
      profileMode: mode,
      weekNumber: data.baby.weekNumber,
      dayInWeek: data.baby.dayInWeek,
      daysSinceBirth: data.baby.daysSinceBirth,
      dueAgeLabel: mode === 'due' ? data.baby.ageLabel : undefined,
      pregnancyWeek: mode === 'due' ? data.baby.weekNumber : undefined,
    }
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
  const prevBabyIdRef = useRef<string | undefined>(undefined)
  const libraryLoadedRef = useRef(false)
  const skipNextDidShowLoadRef = useRef(false)
  const lastWeeklyLoadAtRef = useRef(0)

  const babyId = currentBaby?.id

  const applyWeeklyPlan = useCallback(
    (plan: WeeklyPlanView) => {
      setWeeklyPlan(plan)
      if (babyId) {
        writeWeeklyPlanCache(babyId, plan)
      }
    },
    [babyId],
  )

  /** 预产期以档案为准，避免周计划接口慢返回 born 时误显「游戏库/我的计划」 */
  const profileMode: BabyProfileMode = useMemo(() => {
    if (currentBaby?.profileMode === 'due') {
      return 'due'
    }
    if (weeklyPlan?.mode === 'due') {
      return 'due'
    }
    if (weeklyPlan?.mode === 'born' || currentBaby?.profileMode === 'born') {
      return 'born'
    }
    return 'born'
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
    libraryLoadedRef.current = false
  }, [])

  useEffect(() => {
    if (currentBaby?.profileMode === 'due') {
      setSelectedAgeKey('0-3')
    } else {
      setSelectedAgeKey(guessAgeRangeKey(currentBaby?.daysSinceBirth))
    }
  }, [currentBaby?.daysSinceBirth, currentBaby?.profileMode])

  useEffect(() => {
    if (!babyId) {
      prevBabyIdRef.current = undefined
      resetEduState()
      return
    }
    if (prevBabyIdRef.current === babyId) {
      return
    }
    prevBabyIdRef.current = babyId
    loadGenerationRef.current += 1
    libraryLoadedRef.current = false
    const cached = readWeeklyPlanCache(babyId)
    setWeeklyPlan(cached)
    setLibraryGames([])
    setLibraryPreviewNotice(null)
    setMyPlanItems([])
    setMyPlanDueEmpty(null)
    setDetail(null)
    setFeedbackPlan(null)
  }, [babyId, resetEduState])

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

  const loadLibraryData = useCallback(
    async (
      targetBabyId: string,
      mode: BabyProfileMode,
      generation: number,
    ): Promise<void> => {
      try {
        const library = await loadLibrary(targetBabyId, mode)
        if (generation !== loadGenerationRef.current) {
          return
        }
        setLibraryGames(library.list)
        setLibraryPreviewNotice(library.previewNotice ?? null)
        libraryLoadedRef.current = true
      } catch {
        /* 保留上一屏游戏库 */
      }
    },
    [loadLibrary],
  )

  const loadAll = useCallback(
    async (options?: { background?: boolean; debounce?: boolean }) => {
      if (isGuest || !babyId) {
        return
      }
      const now = Date.now()
      if (options?.debounce && now - lastWeeklyLoadAtRef.current < 800) {
        return
      }
      lastWeeklyLoadAtRef.current = now
      const generation = ++loadGenerationRef.current
      const showBlockingLoading = !options?.background
      if (showBlockingLoading) {
        setLoading(true)
      }
      try {
        const planData = await getWeeklyPlan(babyId)
        if (generation !== loadGenerationRef.current) {
          return
        }

        const isDueProfile = currentBaby?.profileMode === 'due'
        const effectivePlan =
          isDueProfile && planData.mode !== 'due'
            ? readWeeklyPlanCache(babyId) ?? planData
            : planData

        if (isDueProfile && effectivePlan.mode !== 'due') {
          if (!options?.background) {
            setLoading(false)
          }
          void Taro.showToast({
            title: '胎教内容加载异常，请稍后重试',
            icon: 'none',
          })
          return
        }

        applyWeeklyPlan(effectivePlan)
        syncBabyFromWeeklyPlan(effectivePlan, setCurrentBaby)

        const mode = effectivePlan.mode === 'due' ? 'due' : 'born'

        if (mode === 'due') {
          setMyPlanItems([])
          setMyPlanDueEmpty(null)
          setActiveTab((tab) => (tab === 'mine' ? 'weekly' : tab))
          if (showBlockingLoading) {
            setLoading(false)
          }
          void loadLibraryData(babyId, 'due', generation)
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
        libraryLoadedRef.current = true
        if (myPlan.mode === 'due') {
          setMyPlanItems([])
          setMyPlanDueEmpty(myPlan.emptyState ?? null)
        } else {
          setMyPlanItems(myPlan.items)
          setMyPlanDueEmpty(null)
        }
      } finally {
        if (generation === loadGenerationRef.current && showBlockingLoading) {
          setLoading(false)
        }
      }
    },
    [
      applyWeeklyPlan,
      babyId,
      currentBaby?.profileMode,
      isGuest,
      loadLibrary,
      loadLibraryData,
      loadMyPlan,
      setCurrentBaby,
    ],
  )

  useDidShow(() => {
    if (consumeBabyProfileChanged()) {
      if (babyId) {
        clearWeeklyPlanCache(babyId)
      }
      prevBabyIdRef.current = undefined
      resetEduState()
      skipNextDidShowLoadRef.current = true
    }
    const intent = consumeEarlyEduTabIntent()
    if (intent?.tab) {
      setActiveTab(intent.tab)
    }
    if (isGuest || !babyId) {
      return
    }
    if (skipNextDidShowLoadRef.current) {
      skipNextDidShowLoadRef.current = false
      const cached = readWeeklyPlanCache(babyId)
      void loadAll({ background: Boolean(cached), debounce: true })
      return
    }
    const cached = readWeeklyPlanCache(babyId)
    if (cached) {
      setWeeklyPlan(cached)
    }
    void loadAll({ background: true, debounce: true })
  })

  useEffect(() => {
    if (isGuest || !babyId) {
      return
    }
    const cached = readWeeklyPlanCache(babyId)
    void loadAll({ background: Boolean(cached) })
  }, [babyId, isGuest, loadAll])

  useEffect(() => {
    if (isGuest || !babyId || activeTab !== 'library') {
      return
    }
    if (libraryLoadedRef.current && libraryGames.length > 0) {
      return
    }
    const generation = ++loadGenerationRef.current
    void loadLibraryData(babyId, profileMode, generation)
  }, [
    activeTab,
    babyId,
    isGuest,
    libraryGames.length,
    loadLibraryData,
    profileMode,
  ])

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
