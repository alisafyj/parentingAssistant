import { Button, Image, Input, Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listBabies } from '../../api/baby'
import {
  createFeedingRecord,
  createGrowthRecord,
  createSleepRecord,
  getGrowthDashboard,
  type CreateFeedingRecordPayload,
  type CreateGrowthRecordPayload,
  type CreateSleepRecordPayload,
  type FeedingRecordType,
  type GrowthDashboard,
  type GrowthMetric,
  type SleepQuality,
} from '../../api/growth'
import { BabyStatusBar } from '../../components/BabyStatusBar'
import { useAppContext } from '../../context/AppContext'
import { ApiBusinessError } from '../../types/api'
import {
  enqueueGrowthOfflineRecord,
  flushGrowthOfflineQueue,
  readGrowthOfflineQueue,
} from '../../utils/growth-offline-queue'
import styles from './index.module.scss'

type TabKey = 'feeding' | 'sleep' | 'growth'
type ModalKey = 'feeding' | 'sleep' | 'growth' | null

type InputEvent = {
  detail: {
    value: string
  }
}

type PickerEvent = {
  detail: {
    value: string | number | Array<string | number>
  }
}

interface FeedingFormState {
  type: FeedingRecordType
  date: string
  time: string
  endTime: string
  amount: string
  foodName: string
  spoons: string
  grams: string
  note: string
}

interface SleepFormState {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  quality: SleepQuality
  note: string
}

interface GrowthFormState {
  recordDate: string
  weightKg: string
  heightCm: string
  headCircumCm: string
  note: string
}

/** 成长页静态资源（构建时 copy 至 dist/assets/growth） */
const GROWTH_ASSET_DIR = '/assets/growth'
const ASSETS = {
  feedingBg: `${GROWTH_ASSET_DIR}/feeding_top_bg.png`,
  sleepBg: `${GROWTH_ASSET_DIR}/sleep_top_bg.png`,
  growthBg: `${GROWTH_ASSET_DIR}/growth_top_bg.png`,
  /** 喂养：主按钮「记录本次喂养」 */
  feedingRecord: `${GROWTH_ASSET_DIR}/feeding_record_button_icon.png`,
  totalMilk: `${GROWTH_ASSET_DIR}/total_milk_drop_icon.png`,
  breastfeeding: `${GROWTH_ASSET_DIR}/breastfeeding_mother_icon.png`,
  formula: `${GROWTH_ASSET_DIR}/formula_bottle_blue_icon.png`,
  solid: `${GROWTH_ASSET_DIR}/solid_food_bowl_icon.png`,
  startSleep: `${GROWTH_ASSET_DIR}/sleep_start_button_icon.png`,
  sleepPattern: `${GROWTH_ASSET_DIR}/sleep_pattern_grid_icon.png`,
  sleepHistory: `${GROWTH_ASSET_DIR}/sleep_history_icon.png`,
  totalSleep: `${GROWTH_ASSET_DIR}/total_sleep_blue_icon.png`,
  nightSleep: `${GROWTH_ASSET_DIR}/night_sleep_purple_icon.png`,
  nap: `${GROWTH_ASSET_DIR}/nap_green_icon.png`,
  height: `${GROWTH_ASSET_DIR}/growth_height_icon.png`,
  head: `${GROWTH_ASSET_DIR}/growth_head_icon.png`,
  /** 体重暂无独立资源，暂用绿色睡眠圆标（与 growthStatgreen 色调一致） */
  weight: `${GROWTH_ASSET_DIR}/nap_green_icon.png`,
  milestoneTree: `${GROWTH_ASSET_DIR}/milestone_tree_illustration.png`,
} as const

const TAB_LIST: Array<{ key: TabKey; label: string }> = [
  { key: 'feeding', label: '喂养' },
  { key: 'sleep', label: '睡眠' },
  { key: 'growth', label: '生长' },
]

const FEEDING_TYPES: Array<{
  type: FeedingRecordType
  label: string
  icon: string
}> = [
  { type: 'breast', label: '母乳', icon: ASSETS.breastfeeding },
  { type: 'formula', label: '配方奶', icon: ASSETS.formula },
  { type: 'solid', label: '辅食', icon: ASSETS.solid },
]

const METRIC_OPTIONS: Array<{
  key: GrowthMetric
  title: string
  unit: string
  color: string
}> = [
  { key: 'weightKg', title: '体重', unit: 'kg', color: '#30bfa0' },
  { key: 'heightCm', title: '身长', unit: 'cm', color: '#5b9ee6' },
  { key: 'headCircumCm', title: '头围', unit: 'cm', color: '#8d70d6' },
]

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function toHm(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

function combineLocalDateTime(date: string, time: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return new Date(year, month - 1, day, hour, minute, 0).toISOString()
}

function numberOrUndefined(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return undefined
  }
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : undefined
}

function formatHours(minutes: number): string {
  return (minutes / 60).toFixed(1).replace(/\.0$/, '')
}

function feedingIcon(type: FeedingRecordType): string {
  if (type === 'formula') {
    return ASSETS.formula
  }
  if (type === 'solid') {
    return ASSETS.solid
  }
  return ASSETS.breastfeeding
}

function sleepIcon(displayText: string): string {
  return displayText.includes('夜间') ? ASSETS.nightSleep : ASSETS.nap
}

function createEmptyFeedingForm(): FeedingFormState {
  const now = new Date()
  return {
    type: 'formula',
    date: toYmd(now),
    time: toHm(now),
    endTime: toHm(now),
    amount: '',
    foodName: '米粉糊',
    spoons: '',
    grams: '',
    note: '',
  }
}

function createEmptySleepForm(): SleepFormState {
  const now = new Date()
  const end = new Date(now.getTime() + 90 * 60 * 1000)
  return {
    startDate: toYmd(now),
    startTime: toHm(now),
    endDate: toYmd(end),
    endTime: toHm(end),
    quality: 'good',
    note: '',
  }
}

function createEmptyGrowthForm(): GrowthFormState {
  return {
    recordDate: toYmd(new Date()),
    weightKg: '',
    heightCm: '',
    headCircumCm: '',
    note: '',
  }
}

function sampleDashboard(): GrowthDashboard {
  const today = toYmd(new Date())
  return {
    baby: {
      id: 'guest-baby',
      name: '小汤圆',
      gender: 'female',
      weekNumber: 14,
      dayInWeek: 3,
      daysSinceBirth: 73,
      ageLabel: '3个月第2周',
    },
    feeding: {
      date: today,
      totalCount: 5,
      totalAmountMl: 580,
      breastCount: 3,
      formulaCount: 2,
      solidCount: 1,
      solidSummary: '米粉糊 3勺',
      records: [
        {
          id: 'guest-feed-1',
          type: 'formula',
          startTime: new Date().toISOString(),
          endTime: null,
          amount: 120,
          foodDetail: null,
          note: null,
          displayTime: '10:30',
          displayText: '配方奶 120ml',
        },
        {
          id: 'guest-feed-2',
          type: 'breast',
          startTime: new Date().toISOString(),
          endTime: null,
          amount: null,
          foodDetail: null,
          note: null,
          displayTime: '08:15',
          displayText: '母乳 15分钟',
        },
      ],
    },
    sleep: {
      date: today,
      totalMinutes: 750,
      nightMinutes: 540,
      napCount: 2,
      napMinutes: 210,
      records: [
        {
          id: 'guest-sleep-1',
          startTime: new Date().toISOString(),
          endTime: null,
          durationMin: 90,
          quality: 'good',
          note: null,
          displayTime: '14:00 - 15:30',
          displayText: '小睡 1.5h',
        },
        {
          id: 'guest-sleep-2',
          startTime: new Date().toISOString(),
          endTime: null,
          durationMin: 600,
          quality: 'good',
          note: null,
          displayTime: '21:00 - 07:00',
          displayText: '夜间睡眠 10h',
        },
      ],
    },
    growth: {
      latest: {
        weightKg: 6.5,
        heightCm: 62,
        headCircumCm: 40.5,
        recordDate: today,
      },
      charts: {
        weightKg: {
          unit: 'kg',
          points: [
            { date: '2026-03-25', value: 3.6 },
            { date: '2026-04-08', value: 4.3 },
            { date: '2026-04-22', value: 5.1 },
            { date: '2026-05-06', value: 5.8 },
            { date: today, value: 6.5 },
          ],
          referenceLines: [
            { label: 'P15', points: [{ month: 0, value: 2.8 }, { month: 6, value: 6 }] },
            { label: 'P50', points: [{ month: 0, value: 3.4 }, { month: 6, value: 7.2 }] },
            { label: 'P85', points: [{ month: 0, value: 4 }, { month: 6, value: 8.6 }] },
          ],
        },
        heightCm: {
          unit: 'cm',
          points: [
            { date: '2026-03-25', value: 50 },
            { date: '2026-04-08', value: 53 },
            { date: '2026-04-22', value: 56.5 },
            { date: '2026-05-06', value: 59.5 },
            { date: today, value: 62 },
          ],
          referenceLines: [],
        },
        headCircumCm: {
          unit: 'cm',
          points: [
            { date: '2026-03-25', value: 36.5 },
            { date: '2026-04-08', value: 37.5 },
            { date: '2026-04-22', value: 38.5 },
            { date: '2026-05-06', value: 39.5 },
            { date: today, value: 40.5 },
          ],
          referenceLines: [],
        },
      },
      history: [
        {
          id: 'guest-growth-1',
          recordDate: today,
          weightKg: 6.5,
          heightCm: 62,
          headCircumCm: 40.5,
          note: null,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'guest-growth-2',
          recordDate: '2026-05-06',
          weightKg: 5.8,
          heightCm: 59.5,
          headCircumCm: 39.5,
          note: null,
          createdAt: new Date().toISOString(),
        },
      ],
    },
  }
}

export default function GrowthPage() {
  const { currentBaby, setCurrentBaby, isGuest } = useAppContext()
  const [activeTab, setActiveTab] = useState<TabKey>('feeding')
  const [activeMetric, setActiveMetric] = useState<GrowthMetric>('weightKg')
  const [dashboard, setDashboard] = useState<GrowthDashboard | null>(null)
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState<ModalKey>(null)
  const [feedingForm, setFeedingForm] = useState(createEmptyFeedingForm)
  const [sleepForm, setSleepForm] = useState(createEmptySleepForm)
  const [growthForm, setGrowthForm] = useState(createEmptyGrowthForm)
  const [sleepTimerStart, setSleepTimerStart] = useState<string | null>(null)
  const [timerNow, setTimerNow] = useState(Date.now())
  const [offlineCount, setOfflineCount] = useState(readGrowthOfflineQueue().length)

  const themeClass = styles[`theme${activeTab[0].toUpperCase()}${activeTab.slice(1)}`]
  const headerBg =
    activeTab === 'feeding'
      ? ASSETS.feedingBg
      : activeTab === 'sleep'
        ? ASSETS.sleepBg
        : ASSETS.growthBg

  const currentDashboard = dashboard ?? (isGuest ? sampleDashboard() : null)
  const babyId = currentDashboard?.baby.id

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (isGuest) {
        setDashboard(sampleDashboard())
        return
      }
      if (!silent) {
        setLoading(true)
      }
      try {
        let nextBabyId = currentBaby?.id
        if (!nextBabyId) {
          const babies = await listBabies()
          const first = babies[0]
          if (!first) {
            void Taro.reLaunch({ url: '/pages/baby/create/index' })
            return
          }
          nextBabyId = first.id
          setCurrentBaby({ id: first.id, name: first.name, gender: first.gender })
        }

        const data = await getGrowthDashboard({ babyId: nextBabyId })
        setDashboard(data)
        setCurrentBaby({
          id: data.baby.id,
          name: data.baby.name,
          gender: data.baby.gender,
          weekNumber: data.baby.weekNumber,
          dayInWeek: data.baby.dayInWeek,
          daysSinceBirth: data.baby.daysSinceBirth,
        })
      } finally {
        if (!silent) {
          setLoading(false)
        }
      }
    },
    [currentBaby?.id, isGuest, setCurrentBaby],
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
    void syncOfflineQueue().finally(() => {
      void loadDashboard(true)
    })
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

  function requireLogin(): boolean {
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
  }

  function openModal(next: Exclude<ModalKey, null>): void {
    if (requireLogin()) {
      return
    }
    if (next === 'feeding') {
      setFeedingForm(createEmptyFeedingForm())
    }
    if (next === 'sleep') {
      setSleepForm(createEmptySleepForm())
    }
    if (next === 'growth') {
      setGrowthForm(createEmptyGrowthForm())
    }
    setModal(next)
  }

  async function saveWithOffline(
    kind: 'feeding',
    payload: CreateFeedingRecordPayload,
  ): Promise<void>
  async function saveWithOffline(
    kind: 'sleep',
    payload: CreateSleepRecordPayload,
  ): Promise<void>
  async function saveWithOffline(
    kind: 'growth',
    payload: CreateGrowthRecordPayload,
  ): Promise<void>
  async function saveWithOffline(
    kind: 'feeding' | 'sleep' | 'growth',
    payload:
      | CreateFeedingRecordPayload
      | CreateSleepRecordPayload
      | CreateGrowthRecordPayload,
  ): Promise<void> {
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
  }

  async function handleSubmitFeeding(): Promise<void> {
    const startTime = combineLocalDateTime(feedingForm.date, feedingForm.time)
    const payload: CreateFeedingRecordPayload = {
      type: feedingForm.type,
      startTime,
      note: feedingForm.note || undefined,
    }
    if (feedingForm.type === 'breast') {
      payload.endTime = combineLocalDateTime(feedingForm.date, feedingForm.endTime)
    } else if (feedingForm.type === 'formula') {
      payload.amount = numberOrUndefined(feedingForm.amount)
    } else if (feedingForm.type === 'solid') {
      payload.foodDetail = {
        foodName: feedingForm.foodName || '辅食',
        spoons: numberOrUndefined(feedingForm.spoons),
        grams: numberOrUndefined(feedingForm.grams),
      }
    }
    await saveWithOffline('feeding', payload)
  }

  async function handleSubmitSleep(): Promise<void> {
    await saveWithOffline('sleep', {
      startTime: combineLocalDateTime(sleepForm.startDate, sleepForm.startTime),
      endTime: combineLocalDateTime(sleepForm.endDate, sleepForm.endTime),
      quality: sleepForm.quality,
      note: sleepForm.note || undefined,
    })
  }

  async function handleSubmitGrowth(): Promise<void> {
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
  }

  function handleStartSleep(): void {
    if (requireLogin()) {
      return
    }
    setSleepTimerStart(new Date().toISOString())
    setTimerNow(Date.now())
  }

  async function handleWakeUp(): Promise<void> {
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
  }

  const chartData = useMemo(() => {
    const chart = currentDashboard?.growth.charts[activeMetric]
    const points = chart?.points ?? []
    const values = [
      ...points.map((point) => point.value),
      ...(chart?.referenceLines ?? []).flatMap((line) =>
        line.points.map((point) => point.value),
      ),
    ]
    const min = values.length ? Math.min(...values) : 0
    const max = values.length ? Math.max(...values) : 1
    const range = Math.max(1, max - min)
    return {
      chart,
      points: points.map((point, index) => ({
        ...point,
        left: points.length <= 1 ? 50 : (index / (points.length - 1)) * 100,
        bottom: ((point.value - min) / range) * 76 + 8,
      })),
      min,
      max,
    }
  }, [activeMetric, currentDashboard])

  if (!currentDashboard) {
    return (
      <View className={styles.page}>
        <View className={styles.loadingBox}>
          <Text>{loading ? '正在加载成长数据...' : '成长页准备中...'}</Text>
        </View>
      </View>
    )
  }

  const view = currentDashboard

  return (
    <View className={`${styles.page} ${themeClass}`}>
      <View className={styles.heroWrap}>
        <Image className={styles.tabHeroBg} src={headerBg} mode='aspectFill' />
        <BabyStatusBar
          name={view.baby.name}
          ageLabel={view.baby.ageLabel}
          daysSinceBirth={view.baby.daysSinceBirth}
          gender={view.baby.gender}
          backgroundSrc={headerBg}
        />
      </View>

      <View className={styles.sheet}>
        <View className={styles.tabs}>
          {TAB_LIST.map((tab) => (
            <View
              key={tab.key}
              className={`${styles.tabItem} ${
                activeTab === tab.key ? styles.tabItemActive : ''
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              <Text>{tab.label}</Text>
            </View>
          ))}
        </View>

        {offlineCount > 0 ? (
          <View className={styles.offlineTip} onClick={() => void syncOfflineQueue()}>
            <Text>{offlineCount} 条记录待同步，点击重试</Text>
          </View>
        ) : null}

        <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
          {activeTab === 'feeding' ? renderFeeding() : null}
          {activeTab === 'sleep' ? renderSleep() : null}
          {activeTab === 'growth' ? renderGrowth() : null}
        </ScrollView>
      </View>

      {modal ? renderModal() : null}
      {sleepTimerStart ? renderSleepTimer() : null}
    </View>
  )

  function renderFeeding() {
    const summary = view.feeding
    return (
      <View className={styles.tabContent}>
        <View className={styles.primaryAction} onClick={() => openModal('feeding')}>
          <Image
            className={`${styles.primaryIcon} ${styles.iconGlyph}`}
            src={ASSETS.feedingRecord}
            mode='aspectFit'
          />
          <Text>记录本次喂养</Text>
        </View>

        <View className={styles.summaryCard}>
          <View className={styles.cardHeader}>
            <View className={`${styles.iconCircle} ${styles.iconCircleSm}`}>
              <Image
                className={styles.iconCircleImg}
                src={ASSETS.feedingRecord}
                mode='aspectFill'
              />
            </View>
            <Text>今日已喂 </Text>
            <Text className={styles.emphasis}>{summary.totalCount}</Text>
            <Text> 次</Text>
          </View>
          <View className={styles.statGrid}>
            <StatItem
              icon={ASSETS.totalMilk}
              label='总奶量'
              value={`${summary.totalAmountMl || '--'}ml`}
              color='#f45f6f'
            />
            <StatItem
              icon={ASSETS.breastfeeding}
              label='母乳'
              value={`${summary.breastCount} 次`}
              color='#f06f7e'
            />
            <StatItem
              icon={ASSETS.formula}
              label='配方奶'
              value={`${summary.formulaCount} 次`}
              color='#4f94d8'
            />
          </View>
          {summary.solidSummary ? (
            <View className={styles.solidLine}>
              <View className={styles.iconSolidClip}>
                <Image className={styles.iconCircleImg} src={ASSETS.solid} mode='aspectFill' />
              </View>
              <Text>辅食：{summary.solidSummary}</Text>
            </View>
          ) : null}
        </View>

        <View className={styles.entryCard}>
          <View className={styles.entryIconClip}>
            <Image className={styles.iconCircleImg} src={ASSETS.solid} mode='aspectFill' />
          </View>
          <View className={styles.entryText}>
            <Text className={styles.entryTitle}>开始尝试辅食？点击定制辅食计划</Text>
            <Text className={styles.entrySub}>第一版先展示入口，后续接入排敏计划</Text>
          </View>
          <Text className={styles.entryArrow}>›</Text>
        </View>

        <RecordSection title='今天'>
          {summary.records.length ? (
            summary.records.map((record) => (
              <TimelineRow
                key={record.id}
                time={record.displayTime}
                icon={feedingIcon(record.type)}
                title={record.displayText.replace(/\s?\d+ml$/, '')}
                value={record.amount ? `${record.amount}ml` : ''}
              />
            ))
          ) : (
            <EmptyLine text='今天还没有喂养记录' />
          )}
        </RecordSection>
      </View>
    )
  }

  function renderSleep() {
    const summary = view.sleep
    return (
      <View className={styles.tabContent}>
        <View className={styles.sleepActionRow}>
          <View className={styles.primaryActionSleep} onClick={handleStartSleep}>
            <Image
              className={`${styles.primaryIcon} ${styles.iconGlyph}`}
              src={ASSETS.startSleep}
              mode='aspectFit'
            />
            <Text>开始睡觉</Text>
          </View>
          <View className={styles.historyAction} onClick={() => openModal('sleep')}>
            <View className={styles.historyIconClip}>
              <Image
                className={styles.iconCircleImg}
                src={ASSETS.sleepHistory}
                mode='aspectFill'
              />
            </View>
            <Text>补录历史</Text>
            <Text>›</Text>
          </View>
        </View>

        <View className={styles.summaryCard}>
          <Text className={styles.summaryTitle}>今日睡眠总览</Text>
          <View className={styles.statGrid}>
            <StatItem
              icon={ASSETS.totalSleep}
              label='总睡眠'
              value={`${formatHours(summary.totalMinutes)} h`}
              color='#418dec'
            />
            <StatItem
              icon={ASSETS.nightSleep}
              label='夜间'
              value={`${formatHours(summary.nightMinutes)} h`}
              color='#2d3454'
            />
            <StatItem
              icon={ASSETS.nap}
              label='小睡'
              value={`${summary.napCount} 次`}
              sub={`(${formatHours(summary.napMinutes)} h)`}
              color='#52bda5'
            />
          </View>
        </View>

        <View className={`${styles.entryCard} ${styles.sleepEntry}`}>
          <View className={styles.entryIconWideClip}>
            <Image
              className={styles.iconCircleImg}
              src={ASSETS.sleepPattern}
              mode='aspectFill'
            />
          </View>
          <View className={styles.entryText}>
            <Text className={styles.entryTitle}>查看睡眠规律</Text>
            <Text className={styles.entrySub}>了解宝宝的睡眠模式与规律</Text>
          </View>
          <Text className={styles.entryArrow}>›</Text>
        </View>

        <RecordSection title='今天'>
          {summary.records.length ? (
            summary.records.map((record) => (
              <TimelineRow
                key={record.id}
                time={record.displayTime}
                icon={sleepIcon(record.displayText)}
                title={record.displayText.replace(/\s[\d.]+h$/, '')}
                value={
                  record.durationMin !== null
                    ? `${formatHours(record.durationMin)} h`
                    : '进行中'
                }
              />
            ))
          ) : (
            <EmptyLine text='今天还没有睡眠记录' />
          )}
        </RecordSection>
      </View>
    )
  }

  function renderGrowth() {
    const latest = view.growth.latest
    const metric = METRIC_OPTIONS.find((item) => item.key === activeMetric)!
    return (
      <View className={styles.tabContent}>
        <View className={styles.growthStats}>
          <GrowthStat
            icon={ASSETS.weight}
            label='体重'
            value={latest.weightKg}
            unit='kg'
            tone='green'
          />
          <GrowthStat
            icon={ASSETS.height}
            label='身长'
            value={latest.heightCm}
            unit='cm'
            tone='blue'
          />
          <GrowthStat
            icon={ASSETS.head}
            label='头围'
            value={latest.headCircumCm}
            unit='cm'
            tone='purple'
          />
        </View>

        <View className={styles.chartCard}>
          <View className={styles.chartHeader}>
            <View>
              <Text className={styles.chartTitle}>
                {metric.title}
                <Text className={styles.chartTitleEn}>
                  {' '}
                  ({metric.key === 'weightKg' ? 'Weight' : metric.key === 'heightCm' ? 'Height' : 'Head'})
                </Text>
              </Text>
              <Text className={styles.chartSub}>WHO 生长曲线（静态参考线）</Text>
            </View>
            <View className={styles.metricSwitch}>
              {METRIC_OPTIONS.map((item) => (
                <Text
                  key={item.key}
                  className={activeMetric === item.key ? styles.metricActive : ''}
                  onClick={() => setActiveMetric(item.key)}
                >
                  {item.title}
                </Text>
              ))}
            </View>
          </View>
          <View className={styles.chartCanvas}>
            <Text className={styles.axisTop}>{chartData.max.toFixed(1)}</Text>
            <Text className={styles.axisBottom}>{chartData.min.toFixed(1)}</Text>
            {[0, 1, 2].map((line) => (
              <View key={line} className={styles.referenceLine} style={{ top: `${22 + line * 22}%` }}>
                <Text>{line === 0 ? 'P85' : line === 1 ? 'P50' : 'P15'}</Text>
              </View>
            ))}
            {chartData.points.map((point, index) => {
              const next = chartData.points[index + 1]
              const dx = next ? next.left - point.left : 0
              const dy = next ? next.bottom - point.bottom : 0
              const width = next ? Math.sqrt(dx * dx + dy * dy) : 0
              const angle = next ? Math.atan2(-dy, dx) * (180 / Math.PI) : 0
              return (
                <View key={point.date}>
                  {next ? (
                    <View
                      className={styles.chartSegment}
                      style={{
                        left: `${point.left}%`,
                        bottom: `${point.bottom}%`,
                        width: `${width}%`,
                        transform: `rotate(${angle}deg)`,
                        background: metric.color,
                      }}
                    />
                  ) : null}
                  <View
                    className={styles.chartPoint}
                    style={{
                      left: `${point.left}%`,
                      bottom: `${point.bottom}%`,
                      borderColor: metric.color,
                      background: metric.color,
                    }}
                  >
                    {index === chartData.points.length - 1 ? (
                      <Text>{point.value} {metric.unit}</Text>
                    ) : null}
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View className={styles.entryCard}>
          <Image
            className={styles.entryIconMilestone}
            src={ASSETS.milestoneTree}
            mode='aspectFit'
          />
          <View className={styles.entryText}>
            <Text className={styles.entryTitle}>里程碑技能树</Text>
            <Text className={styles.entrySub}>探索宝宝的成长里程碑</Text>
          </View>
          <Text className={styles.entryArrow}>›</Text>
        </View>

        <View className={styles.historyCard}>
          <View className={styles.historyHeader}>
            <Text>生长记录</Text>
            <Text>查看更多 ›</Text>
          </View>
          {view.growth.history.length ? (
            view.growth.history.map((record) => (
              <View key={record.id} className={styles.growthHistoryRow}>
                <Text className={styles.dot}>•</Text>
                <Text>{record.recordDate}</Text>
                <Text>{record.weightKg ?? '--'} kg</Text>
                <Text>{record.heightCm ?? '--'} cm</Text>
                <Text>{record.headCircumCm ?? '--'} cm</Text>
                <Text>›</Text>
              </View>
            ))
          ) : (
            <EmptyLine text='记录第一次生长数据吧' />
          )}
        </View>

        <View className={styles.fab} onClick={() => openModal('growth')}>
          <Text>＋</Text>
        </View>
      </View>
    )
  }

  function renderModal() {
    return (
      <View className={styles.modalMask} catchMove>
        <View className={styles.modalPanel}>
          <View className={styles.modalHeader}>
            <Text>
              {modal === 'feeding'
                ? '记录本次喂养'
                : modal === 'sleep'
                  ? '补录睡眠'
                  : '添加生长数据'}
            </Text>
            <Text onClick={() => setModal(null)}>×</Text>
          </View>
          {modal === 'feeding' ? renderFeedingForm() : null}
          {modal === 'sleep' ? renderSleepForm() : null}
          {modal === 'growth' ? renderGrowthForm() : null}
        </View>
      </View>
    )
  }

  function renderFeedingForm() {
    return (
      <View className={styles.formBody}>
        <View className={styles.typeGrid}>
          {FEEDING_TYPES.map((item) => (
            <View
              key={item.type}
              className={`${styles.typeCard} ${
                feedingForm.type === item.type ? styles.typeCardActive : ''
              }`}
              onClick={() => setFeedingForm((prev) => ({ ...prev, type: item.type }))}
            >
              <View className={styles.iconSolidClip}>
                <Image className={styles.iconCircleImg} src={item.icon} mode='aspectFill' />
              </View>
              <Text>{item.label}</Text>
            </View>
          ))}
        </View>
        <DateTimeFields
          date={feedingForm.date}
          time={feedingForm.time}
          onDate={(date) => setFeedingForm((prev) => ({ ...prev, date }))}
          onTime={(time) => setFeedingForm((prev) => ({ ...prev, time }))}
        />
        {feedingForm.type === 'breast' ? (
          <Field label='结束时间'>
            <Picker
              mode='time'
              value={feedingForm.endTime}
              onChange={(e: PickerEvent) =>
                setFeedingForm((prev) => ({
                  ...prev,
                  endTime: String(e.detail.value),
                }))
              }
            >
              <Text className={styles.pickerText}>{feedingForm.endTime}</Text>
            </Picker>
          </Field>
        ) : null}
        {feedingForm.type === 'formula' ? (
          <Field label='实际喝入量 (ml)'>
            <Input
              type='number'
              value={feedingForm.amount}
              placeholder='如 120'
              onInput={(e: InputEvent) =>
                setFeedingForm((prev) => ({ ...prev, amount: e.detail.value }))
              }
            />
          </Field>
        ) : null}
        {feedingForm.type === 'solid' ? (
          <>
            <Field label='食物名'>
              <Input
                value={feedingForm.foodName}
                placeholder='如 米粉糊'
                onInput={(e: InputEvent) =>
                  setFeedingForm((prev) => ({ ...prev, foodName: e.detail.value }))
                }
              />
            </Field>
            <View className={styles.twoFields}>
              <Field label='勺数'>
                <Input
                  type='number'
                  value={feedingForm.spoons}
                  placeholder='3'
                  onInput={(e: InputEvent) =>
                    setFeedingForm((prev) => ({ ...prev, spoons: e.detail.value }))
                  }
                />
              </Field>
              <Field label='克数'>
                <Input
                  type='number'
                  value={feedingForm.grams}
                  placeholder='可选'
                  onInput={(e: InputEvent) =>
                    setFeedingForm((prev) => ({ ...prev, grams: e.detail.value }))
                  }
                />
              </Field>
            </View>
          </>
        ) : null}
        <Field label='备注'>
          <Input
            value={feedingForm.note}
            placeholder='可选'
            onInput={(e: InputEvent) =>
              setFeedingForm((prev) => ({ ...prev, note: e.detail.value }))
            }
          />
        </Field>
        <Button className={styles.saveButton} onClick={() => void handleSubmitFeeding()}>
          保存记录
        </Button>
      </View>
    )
  }

  function renderSleepForm() {
    return (
      <View className={styles.formBody}>
        <DateTimeFields
          title='入睡时间'
          date={sleepForm.startDate}
          time={sleepForm.startTime}
          onDate={(startDate) => setSleepForm((prev) => ({ ...prev, startDate }))}
          onTime={(startTime) => setSleepForm((prev) => ({ ...prev, startTime }))}
        />
        <DateTimeFields
          title='醒来时间'
          date={sleepForm.endDate}
          time={sleepForm.endTime}
          onDate={(endDate) => setSleepForm((prev) => ({ ...prev, endDate }))}
          onTime={(endTime) => setSleepForm((prev) => ({ ...prev, endTime }))}
        />
        <View className={styles.qualityRow}>
          {(['good', 'average', 'poor'] as SleepQuality[]).map((quality) => (
            <Text
              key={quality}
              className={sleepForm.quality === quality ? styles.qualityActive : ''}
              onClick={() => setSleepForm((prev) => ({ ...prev, quality }))}
            >
              {quality === 'good' ? '安稳' : quality === 'average' ? '一般' : '易醒'}
            </Text>
          ))}
        </View>
        <Field label='备注'>
          <Input
            value={sleepForm.note}
            placeholder='可选'
            onInput={(e: InputEvent) =>
              setSleepForm((prev) => ({ ...prev, note: e.detail.value }))
            }
          />
        </Field>
        <Button className={styles.saveButton} onClick={() => void handleSubmitSleep()}>
          保存睡眠
        </Button>
      </View>
    )
  }

  function renderGrowthForm() {
    return (
      <View className={styles.formBody}>
        <Field label='测量日期'>
          <Picker
            mode='date'
            value={growthForm.recordDate}
            onChange={(e: PickerEvent) =>
              setGrowthForm((prev) => ({
                ...prev,
                recordDate: String(e.detail.value),
              }))
            }
          >
            <Text className={styles.pickerText}>{growthForm.recordDate}</Text>
          </Picker>
        </Field>
        <View className={styles.twoFields}>
          <Field label='体重 kg'>
            <Input
              type='digit'
              value={growthForm.weightKg}
              placeholder='6.5'
              onInput={(e: InputEvent) =>
                setGrowthForm((prev) => ({ ...prev, weightKg: e.detail.value }))
              }
            />
          </Field>
          <Field label='身长 cm'>
            <Input
              type='digit'
              value={growthForm.heightCm}
              placeholder='62.0'
              onInput={(e: InputEvent) =>
                setGrowthForm((prev) => ({ ...prev, heightCm: e.detail.value }))
              }
            />
          </Field>
        </View>
        <Field label='头围 cm'>
          <Input
            type='digit'
            value={growthForm.headCircumCm}
            placeholder='40.5'
            onInput={(e: InputEvent) =>
              setGrowthForm((prev) => ({ ...prev, headCircumCm: e.detail.value }))
            }
          />
        </Field>
        <Field label='备注'>
          <Input
            value={growthForm.note}
            placeholder='可选'
            onInput={(e: InputEvent) =>
              setGrowthForm((prev) => ({ ...prev, note: e.detail.value }))
            }
          />
        </Field>
        <Button className={styles.saveButton} onClick={() => void handleSubmitGrowth()}>
          保存数据
        </Button>
      </View>
    )
  }

  function renderSleepTimer() {
    if (!sleepTimerStart) {
      return null
    }
    const elapsed = Math.max(
      0,
      Math.floor((timerNow - new Date(sleepTimerStart).getTime()) / 1000),
    )
    const hours = Math.floor(elapsed / 3600)
    const minutes = Math.floor((elapsed % 3600) / 60)
    const seconds = elapsed % 60
    return (
      <View className={styles.timerPage} catchMove>
        <View className={styles.timerStars}>
          <Text>z</Text>
          <Text>Z</Text>
          <Text>z</Text>
        </View>
        <Text className={styles.timerTitle}>宝宝正在睡觉</Text>
        <Text className={styles.timerValue}>
          {pad2(hours)}:{pad2(minutes)}:{pad2(seconds)}
        </Text>
        <Text className={styles.timerHint}>
          超过 3 小时无互动时，记得确认宝宝是否已经醒来
        </Text>
        <Button className={styles.wakeButton} onClick={() => void handleWakeUp()}>
          醒来
        </Button>
        <Text className={styles.timerCancel} onClick={() => setSleepTimerStart(null)}>
          取消本次计时
        </Text>
      </View>
    )
  }
}

function StatItem({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: string
  label: string
  value: string
  sub?: string
  color: string
}) {
  return (
    <View className={styles.statItem}>
      <View className={styles.iconCircle}>
        <Image className={styles.iconCircleImg} src={icon} mode='aspectFill' />
      </View>
      <Text className={styles.statLabel}>{label}</Text>
      <Text className={styles.statValue} style={{ color }}>
        {value}
        {sub ? <Text className={styles.statSub}> {sub}</Text> : null}
      </Text>
    </View>
  )
}

function GrowthStat({
  icon,
  label,
  value,
  unit,
  tone,
}: {
  icon: string
  label: string
  value: number | null
  unit: string
  tone: 'green' | 'blue' | 'purple'
}) {
  return (
    <View className={`${styles.growthStat} ${styles[`growthStat${tone}`]}`}>
      <Image src={icon} mode='aspectFit' />
      <View>
        <Text className={styles.growthStatLabel}>{label}</Text>
        <Text className={styles.growthStatValue}>
          {value ?? '--'}
          <Text>{unit}</Text>
        </Text>
        <Text className={styles.growthStatSub}>今天</Text>
      </View>
    </View>
  )
}

function TimelineRow({
  time,
  icon,
  title,
  value,
}: {
  time: string
  icon: string
  title: string
  value: string
}) {
  return (
    <View className={styles.timelineRow}>
      <Text className={styles.timelineTime}>{time}</Text>
      <View className={styles.timelineIconClip}>
        <Image className={styles.iconCircleImg} src={icon} mode='aspectFill' />
      </View>
      <Text className={styles.timelineTitle}>{title}</Text>
      <Text className={styles.timelineValue}>{value}</Text>
      <Text className={styles.rowArrow}>›</Text>
    </View>
  )
}

function RecordSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <View className={styles.recordSection}>
      <View className={styles.recordTitle}>
        <Text className={styles.recordBar} />
        <Text>{title}</Text>
        <Text className={styles.recordFold}>⌃</Text>
      </View>
      <View className={styles.timeline}>{children}</View>
    </View>
  )
}

function EmptyLine({ text }: { text: string }) {
  return (
    <View className={styles.emptyLine}>
      <Text>{text}</Text>
    </View>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <View className={styles.field}>
      <Text>{label}</Text>
      <View className={styles.fieldControl}>{children}</View>
    </View>
  )
}

function DateTimeFields({
  title = '记录时间',
  date,
  time,
  onDate,
  onTime,
}: {
  title?: string
  date: string
  time: string
  onDate: (value: string) => void
  onTime: (value: string) => void
}) {
  return (
    <View>
      <Text className={styles.dateTimeTitle}>{title}</Text>
      <View className={styles.twoFields}>
        <Field label='日期'>
          <Picker
            mode='date'
            value={date}
            onChange={(e: PickerEvent) => onDate(String(e.detail.value))}
          >
            <Text className={styles.pickerText}>{date}</Text>
          </Picker>
        </Field>
        <Field label='时间'>
          <Picker
            mode='time'
            value={time}
            onChange={(e: PickerEvent) => onTime(String(e.detail.value))}
          >
            <Text className={styles.pickerText}>{time}</Text>
          </Picker>
        </Field>
      </View>
    </View>
  )
}
