/**
 * 成长页业务 Hook：数据加载、离线队列、表单与弹窗状态
 */
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createFeedingRecord,
  createGrowthRecord,
  createSleepRecord,
  getGrowthDashboard,
  type CreateFeedingRecordPayload,
  type CreateGrowthRecordPayload,
  type CreateSleepRecordPayload,
  type GrowthDashboard,
  type GrowthMetric,
} from '../../../api/growth'
import { useAppContext } from '../../../context/AppContext'
import { ApiBusinessError } from '../../../types/api'
import { mergeListBabyToCurrentState } from '../../../utils/baby-profile-mode'
import { resolveCurrentBaby } from '../../../utils/resolve-current-baby'
import { consumeBabyProfileChanged } from '../../../utils/baby-profile-changed'
import { consumeGrowthTabIntent } from '../../../utils/tab-navigation-intent'
import {
  enqueueGrowthOfflineRecord,
  flushGrowthOfflineQueue,
  readGrowthOfflineQueue,
} from '../../../utils/growth-offline-queue'
import { resolveGrowthHeaderBg } from '../constants'
import type {
  BornCareHealthTabKey,
  BornPrimarySegmentKey,
  FeedingModalMode,
  GrowthFormState,
  GrowthModalKey,
  GrowthTabKey,
  PrenatalCarePreviewTabKey,
  PrenatalPrimarySegmentKey,
  SleepFormState,
} from '../types'
import { buildGrowthChartViewData } from '../utils/chart'
import { combineLocalDateTime, numberOrUndefined } from '../utils/date'
import { buildFeedingSubmitResult } from '../utils/feeding-submit'
import { submitSolidFeedingRecord } from '../utils/submit-solid-feeding'
import {
  createEmptyFeedingForm,
  createEmptyGrowthForm,
  createEmptySleepForm,
} from '../utils/form-factory'
import { createGuestGrowthDashboard } from '../utils/sample-dashboard'

export function useGrowthPage() {
  const { currentBaby, setCurrentBaby, isGuest } = useAppContext()
  const [bornSegment, setBornSegment] = useState<BornPrimarySegmentKey>('record')
  const [activeTab, setActiveTab] = useState<GrowthTabKey>('feeding')
  const [bornCareTab, setBornCareTab] = useState<BornCareHealthTabKey>('care')
  const [prenatalSegment, setPrenatalSegment] =
    useState<PrenatalPrimarySegmentKey>('record')
  const [prenatalCareTab, setPrenatalCareTab] =
    useState<PrenatalCarePreviewTabKey>('maternal')
  const [activeMetric, setActiveMetric] = useState<GrowthMetric>('weightKg')
  const [dashboard, setDashboard] = useState<GrowthDashboard | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [modal, setModal] = useState<GrowthModalKey>(null)
  const [feedingModalMode, setFeedingModalMode] = useState<FeedingModalMode>('now')
  const [feedingForm, setFeedingForm] = useState(createEmptyFeedingForm)
  const [sleepForm, setSleepForm] = useState(createEmptySleepForm)
  const [growthForm, setGrowthForm] = useState(createEmptyGrowthForm)
  const [sleepTimerStart, setSleepTimerStart] = useState<string | null>(null)
  const [timerNow, setTimerNow] = useState(Date.now())
  const [offlineCount, setOfflineCount] = useState(readGrowthOfflineQueue().length)

  const applyDefaultNavigation = useCallback(() => {
    setBornSegment('record')
    setActiveTab('feeding')
    setBornCareTab('care')
    setPrenatalSegment('record')
    setPrenatalCareTab('maternal')
  }, [])

  const applyGrowthIntent = useCallback(
    (intent: NonNullable<ReturnType<typeof consumeGrowthTabIntent>>) => {
      if (intent.bornSegment) {
        setBornSegment(intent.bornSegment)
      }
      if (intent.tab) {
        setActiveTab(intent.tab)
        if (!intent.bornSegment) {
          setBornSegment('record')
        }
      }
      if (intent.careHealthTab) {
        setBornCareTab(intent.careHealthTab)
        setBornSegment('careHealth')
      }
      if (intent.prenatalSegment) {
        setPrenatalSegment(intent.prenatalSegment)
      }
      if (intent.prenatalTab === 'fetal') {
        setPrenatalSegment('record')
      }
      if (intent.prenatalTab === 'maternal' || intent.prenatalTab === 'preview') {
        setPrenatalCareTab(intent.prenatalTab)
        setPrenatalSegment('carePreview')
      }
    },
    [],
  )

  const currentDashboard = dashboard ?? (isGuest ? createGuestGrowthDashboard() : null)
  const babyId = currentDashboard?.baby.id
  const headerBg = resolveGrowthHeaderBg(
    currentDashboard?.mode === 'prenatal' ? 'prenatal' : 'born',
    bornSegment,
    activeTab,
  )

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (isGuest) {
        setDashboard(createGuestGrowthDashboard())
        setLoadError(null)
        return
      }
      const showLoading = !silent || dashboard === null
      if (showLoading) {
        setLoading(true)
      }
      try {
        setLoadError(null)
        const resolved = await resolveCurrentBaby(currentBaby)
        if (!resolved) {
          void Taro.reLaunch({ url: '/pages/baby/create/index' })
          return
        }
        if (resolved.fallbackFromStale) {
          setCurrentBaby(resolved.state)
        }
        const data = await getGrowthDashboard({ babyId: resolved.baby.id })
        setDashboard(data)
        setCurrentBaby(
          mergeListBabyToCurrentState(resolved.baby, {
            ...resolved.state,
            weekNumber: data.baby.weekNumber,
            dayInWeek: data.baby.dayInWeek,
            daysSinceBirth: data.baby.daysSinceBirth,
          }),
        )
      } catch (err) {
        const message =
          err instanceof ApiBusinessError
            ? err.message
            : err instanceof Error
              ? err.message
              : '请检查网络后重试'
        setLoadError(message)
        if (!dashboard) {
          void Taro.showToast({ title: '成长数据加载失败', icon: 'none' })
        }
      } finally {
        if (showLoading) {
          setLoading(false)
        }
      }
    },
    [currentBaby?.id, dashboard, isGuest, setCurrentBaby],
  )

  const syncOfflineQueue = useCallback(async () => {
    if (isGuest) {
      return
    }
    const result = await flushGrowthOfflineQueue()
    setOfflineCount(result.remaining)
    if (result.synced > 0) {
      void Taro.showToast({ title: `已同步${result.synced}条记录`, icon: 'none' })
      await loadDashboard(true)
    }
  }, [isGuest, loadDashboard])

  useDidShow(() => {
    const profileChanged = consumeBabyProfileChanged()
    const intent = consumeGrowthTabIntent()
    if (profileChanged) {
      applyDefaultNavigation()
    } else if (intent) {
      applyGrowthIntent(intent)
    }
    void syncOfflineQueue().finally(() => {
      void loadDashboard(profileChanged ? false : Boolean(dashboard))
    })
    if (intent?.openModal) {
      setTimeout(() => {
        setModal(intent.openModal ?? null)
      }, 120)
    }
  })

  usePullDownRefresh(() => {
    void syncOfflineQueue()
      .finally(() => loadDashboard(true))
      .finally(() => Taro.stopPullDownRefresh())
  })

  useEffect(() => {
    const handler = (res: { isConnected: boolean }) => {
      if (res.isConnected) {
        void syncOfflineQueue()
      }
    }
    Taro.onNetworkStatusChange(handler)
    return () => {
      Taro.offNetworkStatusChange?.(handler)
    }
  }, [syncOfflineQueue])

  useEffect(() => {
    if (!sleepTimerStart) {
      return undefined
    }
    const timer = setInterval(() => {
      setTimerNow(Date.now())
    }, 1000)
    return () => clearInterval(timer)
  }, [sleepTimerStart])

  const requireLogin = useCallback((): boolean => {
    if (!isGuest) {
      return false
    }
    void Taro.showModal({
      title: '登录后保存记录',
      content: '登录后可以云端同步宝宝的喂养、睡眠和生长数据。',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          void Taro.reLaunch({ url: '/pages/welcome/index' })
        }
      },
    })
    return true
  }, [isGuest])

  const openModal = useCallback(
    (
      next: Exclude<GrowthModalKey, null>,
      options?: { feedingMode?: FeedingModalMode },
    ) => {
      if (requireLogin()) {
        return
      }
      if (next === 'feeding') {
        const mode = options?.feedingMode ?? 'now'
        setFeedingModalMode(mode)
        setFeedingForm(createEmptyFeedingForm(new Date(), mode))
      }
      if (next === 'sleep') {
        setSleepForm(createEmptySleepForm())
      }
      if (next === 'growth') {
        setGrowthForm(createEmptyGrowthForm())
      }
      setModal(next)
    },
    [requireLogin],
  )

  const saveWithOffline = useCallback(
    async (
      kind: 'feeding' | 'sleep' | 'growth',
      payload:
        | CreateFeedingRecordPayload
        | CreateSleepRecordPayload
        | CreateGrowthRecordPayload,
    ) => {
      if (!babyId) {
        return
      }
      try {
        if (kind === 'feeding') {
          await createFeedingRecord(babyId, payload as CreateFeedingRecordPayload)
        } else if (kind === 'sleep') {
          await createSleepRecord(babyId, payload as CreateSleepRecordPayload)
        } else {
          await createGrowthRecord(babyId, payload as CreateGrowthRecordPayload)
        }
        void Taro.showToast({ title: '记录成功', icon: 'success' })
        setModal(null)
        await loadDashboard(true)
      } catch (err) {
        const shouldQueue =
          !(err instanceof ApiBusinessError) || err.code === 0 || err.code >= 500
        if (!shouldQueue) {
          return
        }
        const count = enqueueGrowthOfflineRecord({
          babyId,
          kind,
          payload: payload as CreateFeedingRecordPayload &
            CreateSleepRecordPayload &
            CreateGrowthRecordPayload,
        })
        setOfflineCount(count)
        setModal(null)
        void Taro.showToast({ title: '已暂存，联网后同步', icon: 'none' })
      }
    },
    [babyId, loadDashboard],
  )

  const handleSubmitFeeding = useCallback(async () => {
    if (feedingForm.type === 'solid') {
      if (requireLogin()) {
        return
      }
      if (!babyId) {
        return
      }
      const saved = await submitSolidFeedingRecord({
        babyId,
        form: feedingForm,
        mode: feedingModalMode,
        isGuest,
        foods: [],
      })
      if (saved) {
        setModal(null)
        await loadDashboard(true)
      }
      return
    }

    const result = buildFeedingSubmitResult(feedingForm, new Date(), feedingModalMode)
    if (!result.ok) {
      void Taro.showToast({ title: result.message, icon: 'none' })
      return
    }
    await saveWithOffline('feeding', result.payload)
  }, [
    babyId,
    feedingForm,
    feedingModalMode,
    isGuest,
    loadDashboard,
    requireLogin,
    saveWithOffline,
  ])

  const handleSubmitSleep = useCallback(async () => {
    await saveWithOffline('sleep', {
      startTime: combineLocalDateTime(sleepForm.startDate, sleepForm.startTime),
      endTime: combineLocalDateTime(sleepForm.endDate, sleepForm.endTime),
      quality: sleepForm.quality,
      note: sleepForm.note || undefined,
    })
  }, [sleepForm, saveWithOffline])

  const handleSubmitGrowth = useCallback(async () => {
    const payload: CreateGrowthRecordPayload = {
      recordDate: growthForm.recordDate,
      weightKg: numberOrUndefined(growthForm.weightKg),
      heightCm: numberOrUndefined(growthForm.heightCm),
      headCircumCm: numberOrUndefined(growthForm.headCircumCm),
      note: growthForm.note || undefined,
    }
    if (
      payload.weightKg === undefined &&
      payload.heightCm === undefined &&
      payload.headCircumCm === undefined
    ) {
      void Taro.showToast({ title: '至少填写一项数据', icon: 'none' })
      return
    }
    await saveWithOffline('growth', payload)
  }, [growthForm, saveWithOffline])

  const handleStartSleep = useCallback(() => {
    if (requireLogin()) {
      return
    }
    setSleepTimerStart(new Date().toISOString())
    setTimerNow(Date.now())
  }, [requireLogin])

  const handleWakeUp = useCallback(async () => {
    if (!sleepTimerStart) {
      return
    }
    const start = sleepTimerStart
    setSleepTimerStart(null)
    await saveWithOffline('sleep', {
      startTime: start,
      endTime: new Date().toISOString(),
      quality: 'good',
    })
  }, [sleepTimerStart, saveWithOffline])

  const chartData = useMemo(
    () =>
      buildGrowthChartViewData(
        currentDashboard,
        activeMetric,
        currentDashboard?.baby.birthDate,
      ),
    [activeMetric, currentDashboard],
  )

  return {
    loading,
    loadError,
    reloadDashboard: () => loadDashboard(false),
    bornSegment,
    setBornSegment,
    activeTab,
    setActiveTab,
    bornCareTab,
    setBornCareTab,
    prenatalSegment,
    setPrenatalSegment,
    prenatalCareTab,
    setPrenatalCareTab,
    activeMetric,
    setActiveMetric,
    headerBg,
    currentDashboard,
    modal,
    setModal,
    feedingModalMode,
    feedingForm,
    setFeedingForm,
    sleepForm,
    setSleepForm,
    growthForm,
    setGrowthForm,
    sleepTimerStart,
    setSleepTimerStart,
    timerNow,
    offlineCount,
    syncOfflineQueue,
    openModal,
    handleSubmitFeeding,
    handleSubmitSleep,
    handleSubmitGrowth,
    handleStartSleep,
    handleWakeUp,
    chartData,
  }
}
