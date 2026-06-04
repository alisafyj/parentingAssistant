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
import { useEducationGameFavorites } from '../../../hooks/use-education-game-favorites'
import type { EducationGameFavoriteSnapshot } from '../../../utils/education-game-favorites'
import type { BabyProfileMode, CurrentBabyState } from '../../../types/user'
import type { EarlyEduTabKey } from '../types'
import { guessAgeRangeKey, resolveAgeRange } from '../utils/age-range'
import { buildWeekCalendarDays, toYmd } from '../utils/week-calendar'
import { isDueProfileBaby } from '../../../utils/baby-profile-mode'
import { consumeBabyProfileChanged } from '../../../utils/baby-profile-changed'
import { syncCustomTabBarLabels } from '../../../utils/custom-tab-bar'
import { resolveEducationGameId } from '../../../utils/education-game-resolve'
import { pickValidPregnancyWeek } from '../../../utils/pregnancy-week-param'
import {
  consumeEarlyEduTabIntent,
  type EarlyEduGameSearchIntent,
} from '../../../utils/tab-navigation-intent'
import { getEarlyEduTabs } from '../constants'
import {
  isDueEarlyEduProfile,
  resolveEarlyEduProfileMode,
} from '../utils/resolve-profile-mode'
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
  gameFavorites: EducationGameFavoriteSnapshot[]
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
  toggleDetailBookmark: () => void
  handleLibraryToggleBookmark: (game: GameListItemView) => void
  handleFavoriteSnapshotToggle: (item: EducationGameFavoriteSnapshot) => void
  requireLogin: () => void
  joinPlan: (plan: PlanItemView) => Promise<void>
  leavePlan: (plan: PlanItemView) => Promise<void>
  selectMyPlanDate: (ymd: string) => void
  openFeedback: (plan: PlanItemView) => void
  closeFeedback: () => void
  submitFeedback: (payload: { emotion?: string; note?: string }) => Promise<void>
}

function buildBabyStateFromWeeklyPlan(
  prev: CurrentBabyState | null,
  data: WeeklyPlanView,
): CurrentBabyState {
  const mode = data.mode === 'due' ? 'due' : 'born'
  // 已有出生日期时，禁止周计划接口把档案打回预产期
  if (prev?.birthDate) {
    return {
      ...prev,
      id: data.baby.id,
      name: data.baby.name,
      gender: data.baby.gender,
      profileMode: 'born',
      weekNumber: data.baby.weekNumber,
      dayInWeek: data.baby.dayInWeek,
      daysSinceBirth: data.baby.daysSinceBirth,
    }
  }
  // 预产期档案：保留 expectedDate，避免底部 Tab 误显示「早教」
  if (isDueProfileBaby(prev)) {
    return {
      ...prev,
      id: data.baby.id,
      name: data.baby.name,
      gender: data.baby.gender,
      profileMode: 'due',
      weekNumber:
        mode === 'due' ? data.baby.weekNumber : prev.weekNumber ?? data.baby.weekNumber,
      dayInWeek:
        mode === 'due' ? data.baby.dayInWeek : prev.dayInWeek ?? data.baby.dayInWeek,
      daysSinceBirth: 0,
      dueAgeLabel: mode === 'due' ? data.baby.ageLabel : prev.dueAgeLabel,
      pregnancyWeek:
        mode === 'due'
          ? (data.prenatalPlan?.pregnancyWeek ?? data.baby.weekNumber)
          : prev.pregnancyWeek,
    }
  }
  if (prev?.profileMode === 'due' && mode === 'born') {
    return prev
  }
  return {
    id: data.baby.id,
    name: data.baby.name,
    gender: data.baby.gender,
    profileMode: mode,
    birthDate: prev?.birthDate ?? null,
    expectedDate: prev?.expectedDate ?? null,
    daysUntilDue: prev?.daysUntilDue ?? null,
    weekNumber: data.baby.weekNumber,
    dayInWeek: data.baby.dayInWeek,
    daysSinceBirth: data.baby.daysSinceBirth,
    dueAgeLabel: mode === 'due' ? data.baby.ageLabel : undefined,
    pregnancyWeek: mode === 'due' ? data.baby.weekNumber : undefined,
  }
}

function isSameBabyWeekSnapshot(a: CurrentBabyState, b: CurrentBabyState): boolean {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.gender === b.gender &&
    a.profileMode === b.profileMode &&
    a.weekNumber === b.weekNumber &&
    a.dayInWeek === b.dayInWeek &&
    a.daysSinceBirth === b.daysSinceBirth &&
    a.dueAgeLabel === b.dueAgeLabel &&
    a.pregnancyWeek === b.pregnancyWeek
  )
}

function syncBabyFromWeeklyPlan(
  data: WeeklyPlanView,
  setCurrentBaby: ReturnType<typeof useAppContext>['setCurrentBaby'],
): void {
  setCurrentBaby((prev) => {
    const resolvedPrev =
      typeof prev === 'function' || prev === null ? null : prev
    const next = buildBabyStateFromWeeklyPlan(resolvedPrev, data)
    if (resolvedPrev && isSameBabyWeekSnapshot(resolvedPrev, next)) {
      return resolvedPrev
    }
    return next
  })
  syncCustomTabBarLabels()
}

export function useEarlyEduPage(): UseEarlyEduPageResult {
  const { currentBaby, isGuest, setCurrentBaby, refreshCurrentBabyWeekAge } =
    useAppContext()
  const [activeTab, setActiveTab] = useState<EarlyEduTabKey>('weekly')
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanView | null>(() => {
    const id = currentBaby?.id
    return id ? readWeeklyPlanCache(id) : null
  })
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
  const [detailPlan, setDetailPlan] = useState<PlanItemView | null>(null)
  const [feedbackPlan, setFeedbackPlan] = useState<PlanItemView | null>(null)
  const [myPlanSelectedDate, setMyPlanSelectedDate] = useState(() => toYmd(new Date()))
  /** 仅用于周计划 loadAll 的并发取消，勿与游戏库/我的计划筛选共用 */
  const loadGenerationRef = useRef(0)
  const libraryFilterGenerationRef = useRef(0)
  const myPlanGenerationRef = useRef(0)
  /** 游戏库独立序号，避免与周计划 loadAll 争用 generation 导致预习列表被丢弃 */
  const libraryRequestIdRef = useRef(0)
  const prevBabyIdRef = useRef<string | undefined>(undefined)
  const libraryLoadedRef = useRef(false)
  const skipNextDidShowLoadRef = useRef(false)
  const lastWeeklyLoadAtRef = useRef(0)
  const pendingGameIntentRef = useRef<{
    openGameId?: string
    openGameSearch?: EarlyEduGameSearchIntent
  } | null>(null)
  const requestedPregnancyWeekRef = useRef<number | undefined>(undefined)
  const pendingTabIntentRef = useRef<EarlyEduTabKey | null>(null)

  const babyId = currentBaby?.id
  const { favorites: gameFavorites, isFavorite, toggleFavorite, toggleFavoriteBySnapshot } =
    useEducationGameFavorites(babyId)
  const currentBabyRef = useRef(currentBaby)
  currentBabyRef.current = currentBaby
  const weeklyPlanRef = useRef(weeklyPlan)
  weeklyPlanRef.current = weeklyPlan

  const applyWeeklyPlan = useCallback(
    (plan: WeeklyPlanView) => {
      setWeeklyPlan(plan)
      if (babyId) {
        const week =
          plan.mode === 'due'
            ? pickValidPregnancyWeek(
                requestedPregnancyWeekRef.current,
                plan.prenatalPlan?.pregnancyWeek,
                plan.baby.weekNumber,
              )
            : undefined
        writeWeeklyPlanCache(babyId, plan, week)
      }
    },
    [babyId],
  )

  const profileMode: BabyProfileMode = useMemo(
    () => resolveEarlyEduProfileMode(currentBaby, weeklyPlan),
    [currentBaby, weeklyPlan],
  )

  const setActiveTabSafe = useCallback(
    (tab: EarlyEduTabKey) => {
      const allowed = getEarlyEduTabs(profileMode).map((item) => item.key)
      setActiveTab(allowed.includes(tab) ? tab : 'weekly')
    },
    [profileMode],
  )

  useEffect(() => {
    if (profileMode === 'due' && activeTab === 'mine') {
      setActiveTabSafe('weekly')
    }
  }, [activeTab, profileMode, setActiveTabSafe])

  useEffect(() => {
    if (pendingTabIntentRef.current) {
      setActiveTabSafe(pendingTabIntentRef.current)
      pendingTabIntentRef.current = null
    }
  }, [profileMode, setActiveTabSafe])

  const myPlanCalendarDays = useMemo(
    () => buildWeekCalendarDays(myPlanSelectedDate),
    [myPlanSelectedDate],
  )

  const resetEduState = useCallback(() => {
    loadGenerationRef.current += 1
    libraryRequestIdRef.current += 1
    requestedPregnancyWeekRef.current = undefined
    pendingTabIntentRef.current = null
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

  const resolveDuePregnancyWeekForRequest = useCallback((): number | undefined => {
    return pickValidPregnancyWeek(
      requestedPregnancyWeekRef.current,
      currentBaby?.pregnancyWeek,
      weeklyPlan?.prenatalPlan?.pregnancyWeek,
      weeklyPlan?.baby.weekNumber,
    )
  }, [currentBaby?.pregnancyWeek, weeklyPlan])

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
    libraryRequestIdRef.current += 1
    libraryLoadedRef.current = false
    requestedPregnancyWeekRef.current = undefined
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
      isBookmarked:
        isFavorite(game.id) || game.isBookmarked || joinedGameIds.has(game.id),
    }))
  }, [isFavorite, libraryGames, profileMode, weeklyPlan?.plans])

  const findPlanByGameId = useCallback(
    (gameId: string): PlanItemView | null => {
      return weeklyPlan?.plans?.find((plan) => plan.gameId === gameId) ?? null
    },
    [weeklyPlan?.plans],
  )

  useEffect(() => {
    if (!detail?.id) {
      return
    }
    setDetailPlan(findPlanByGameId(detail.id))
  }, [detail?.id, findPlanByGameId, weeklyPlan?.plans])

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
    async (targetBabyId: string, mode: BabyProfileMode): Promise<void> => {
      const requestId = ++libraryRequestIdRef.current
      try {
        const library = await loadLibrary(targetBabyId, mode)
        if (requestId !== libraryRequestIdRef.current) {
          return
        }
        setLibraryGames(library.list)
        setLibraryPreviewNotice(library.previewNotice ?? null)
        libraryLoadedRef.current = library.list.length > 0
      } catch {
        libraryLoadedRef.current = false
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
      const dueWeek = resolveDuePregnancyWeekForRequest()
      const cachedPlan = readWeeklyPlanCache(babyId, dueWeek)
      const isDueProfile = isDueEarlyEduProfile(currentBaby, cachedPlan ?? weeklyPlan)
      const hasDisplayableDuePlan =
        cachedPlan?.mode === 'due' && Boolean(cachedPlan.prenatalPlan)
      const showBlockingLoading =
        !options?.background && !(isDueProfile && hasDisplayableDuePlan)
      if (showBlockingLoading) {
        setLoading(true)
      } else if (isDueProfile && hasDisplayableDuePlan && cachedPlan) {
        applyWeeklyPlan(cachedPlan)
      }
      try {
        const planData = await getWeeklyPlan(
          babyId,
          isDueProfile ? dueWeek : undefined,
        )
        if (generation !== loadGenerationRef.current) {
          return
        }

        const effectivePlan =
          isDueProfile && planData.mode !== 'due'
            ? cachedPlan ?? planData
            : planData

        if (isDueProfile && effectivePlan.mode !== 'due') {
          void Taro.showToast({
            title: '胎教内容加载异常，请稍后重试',
            icon: 'none',
          })
          await loadLibraryData(babyId, 'due')
          return
        }

        applyWeeklyPlan(effectivePlan)
        syncBabyFromWeeklyPlan(effectivePlan, setCurrentBaby)

        const mode = effectivePlan.mode === 'due' ? 'due' : 'born'

        if (mode === 'due') {
          setMyPlanItems([])
          setMyPlanDueEmpty(null)
          setActiveTab((tab) => (tab === 'mine' ? 'weekly' : tab))
          await loadLibraryData(babyId, 'due')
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
      } catch {
        if (generation === loadGenerationRef.current) {
          void Taro.showToast({
            title: '本周计划加载失败，请稍后重试',
            icon: 'none',
          })
        }
      } finally {
        if (showBlockingLoading && generation === loadGenerationRef.current) {
          setLoading(false)
        }
      }
    },
    [
      applyWeeklyPlan,
      babyId,
      isGuest,
      loadLibrary,
      loadLibraryData,
      loadMyPlan,
      resolveDuePregnancyWeekForRequest,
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
    if (intent?.pregnancyWeek != null) {
      requestedPregnancyWeekRef.current = pickValidPregnancyWeek(intent.pregnancyWeek)
    }
    if (intent?.tab) {
      pendingTabIntentRef.current = intent.tab
      setActiveTabSafe(intent.tab)
    }
    if (intent?.openGameId || intent?.openGameSearch) {
      pendingGameIntentRef.current = {
        openGameId: intent.openGameId,
        openGameSearch: intent.openGameSearch,
      }
    }
    if (isGuest || !babyId) {
      return
    }
    if (
      currentBaby?.profileMode !== 'due' &&
      Boolean(currentBaby?.expectedDate)
    ) {
      void refreshCurrentBabyWeekAge()
    }
    if (skipNextDidShowLoadRef.current) {
      skipNextDidShowLoadRef.current = false
      const cached = readWeeklyPlanCache(
        babyId,
        resolveDuePregnancyWeekForRequest(),
      )
      void loadAll({ background: Boolean(cached), debounce: true })
      return
    }
    const cached = readWeeklyPlanCache(babyId, resolveDuePregnancyWeekForRequest())
    if (cached) {
      setWeeklyPlan(cached)
    }
    void loadAll({ background: true, debounce: true })
  })

  useEffect(() => {
    if (isGuest || !babyId) {
      return
    }
    const dueWeek = resolveDuePregnancyWeekForRequest()
    const cached = readWeeklyPlanCache(babyId, dueWeek)
    const dueCached =
      cached?.mode === 'due' && Boolean(cached.prenatalPlan)
    void loadAll({
      background: Boolean(
        dueCached || isDueEarlyEduProfile(currentBabyRef.current, cached),
      ),
    })
    // 仅宝宝切换时拉全量；勿依赖 currentBaby，避免 loadAll 内 syncBaby 触发死循环
    // eslint-disable-next-line react-hooks/exhaustive-deps -- babyId/isGuest 即可
  }, [babyId, isGuest, loadAll])

  useEffect(() => {
    if (isGuest || !babyId || activeTab !== 'library') {
      return
    }
    if (libraryLoadedRef.current && libraryGames.length > 0) {
      return
    }
    void loadLibraryData(babyId, profileMode)
  }, [
    activeTab,
    babyId,
    isGuest,
    libraryGames.length,
    loadLibraryData,
    profileMode,
  ])

  /** 预产期「新生儿预习」：独立拉取 0–3 月游戏，筛选变更时重新请求 */
  useEffect(() => {
    if (isGuest || !babyId || profileMode !== 'due') {
      return
    }
    void loadLibraryData(babyId, 'due')
  }, [
    babyId,
    isGuest,
    profileMode,
    selectedModule,
    keyword,
    loadLibraryData,
  ])

  useEffect(() => {
    if (isGuest || profileMode === 'due') {
      return
    }
    const generation = ++libraryFilterGenerationRef.current
    void (async () => {
      try {
        const library = await loadLibrary(babyId, 'born')
        if (generation !== libraryFilterGenerationRef.current) {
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
    const generation = ++myPlanGenerationRef.current
    void (async () => {
      try {
        const myPlan = await loadMyPlan(babyId)
        if (generation !== myPlanGenerationRef.current) {
          return
        }
        setMyPlanItems(myPlan.items)
        setMyPlanDueEmpty(myPlan.emptyState ?? null)
      } catch {
        /* 日期切换失败时保留上一屏 */
      }
    })()
  }, [babyId, isGuest, loadMyPlan, profileMode])

  const openDetail = useCallback(
    async (gameId: string) => {
      try {
        const data = await getEducationGameDetail(gameId)
        setDetailPlan(findPlanByGameId(gameId))
        setDetail({
          ...data,
          isBookmarked: isFavorite(gameId),
        })
      } catch {
        void Taro.showToast({ title: '游戏详情加载失败', icon: 'none' })
      }
    },
    [findPlanByGameId, isFavorite],
  )

  const closeDetail = useCallback(() => {
    setDetail(null)
    setDetailPlan(null)
  }, [])

  const toggleDetailBookmark = useCallback(() => {
    if (!detail) {
      return
    }
    const added = toggleFavorite(detail)
    setDetail({
      ...detail,
      isBookmarked: added,
    })
    void Taro.showToast({
      title: added ? '已加入收藏' : '已取消收藏',
      icon: 'none',
    })
  }, [detail, toggleFavorite])

  const handleLibraryToggleBookmark = useCallback(
    (game: GameListItemView) => {
      const added = toggleFavorite(game)
      void Taro.showToast({
        title: added ? '已加入收藏' : '已取消收藏',
        icon: 'none',
      })
    },
    [toggleFavorite],
  )

  const handleFavoriteSnapshotToggle = useCallback(
    (item: EducationGameFavoriteSnapshot) => {
      const added = toggleFavoriteBySnapshot({
        gameId: item.gameId,
        title: item.title,
        moduleLabel: item.moduleLabel,
        coverImage: item.coverImage,
      })
      void Taro.showToast({
        title: added ? '已加入收藏' : '已取消收藏',
        icon: 'none',
      })
    },
    [toggleFavoriteBySnapshot],
  )

  useEffect(() => {
    const pending = pendingGameIntentRef.current
    if (!pending || isGuest || !babyId) {
      return
    }
    void (async () => {
      try {
        if (pending.openGameId) {
          pendingGameIntentRef.current = null
          await openDetail(pending.openGameId)
          return
        }
        if (pending.openGameSearch) {
          const gameId = await resolveEducationGameId(babyId, pending.openGameSearch)
          pendingGameIntentRef.current = null
          if (gameId) {
            await openDetail(gameId)
          } else {
            void Taro.showToast({ title: '未找到相关游戏', icon: 'none' })
          }
        }
      } catch {
        pendingGameIntentRef.current = null
        void Taro.showToast({ title: '打开游戏失败', icon: 'none' })
      }
    })()
  }, [activeTab, babyId, isGuest, openDetail, weeklyPlan])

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
    setActiveTab: setActiveTabSafe,
    isGuest,
    weeklyPlan,
    libraryGames: decoratedLibraryGames,
    gameFavorites,
    libraryPreviewNotice,
    handleFavoriteSnapshotToggle,
    myPlanItems,
    myPlanDueEmpty,
    myPlanSelectedDate,
    myPlanCalendarDays,
    selectedAgeKey,
    selectedModule,
    keyword,
    loading,
    detail,
    detailPlan,
    feedbackPlan,
    setKeyword,
    setSelectedAgeKey,
    setSelectedModule,
    openDetail,
    closeDetail,
    toggleDetailBookmark,
    handleLibraryToggleBookmark,
    requireLogin,
    joinPlan,
    leavePlan,
    selectMyPlanDate,
    openFeedback,
    closeFeedback,
    submitFeedback,
  }
}
