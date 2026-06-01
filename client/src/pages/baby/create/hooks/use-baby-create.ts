/**
 * 创建宝宝档案：分步表单状态与提交
 */
import Taro from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import {
  createBabyProfile,
  getBabyProfile,
  type BabyFeedingType,
  type BabyGender,
  type BabyProfileMode,
  type CreateBabyPayload,
} from '../../../../api/baby'
import { MAX_BABY_COUNT } from '../../../../constants/baby'
import { useAppContext } from '../../../../context/AppContext'
import type { CurrentBabyState } from '../../../../types/user'
import type { CalendarCell, CreateBabyStep } from '../types'
import {
  addDays,
  getCalendarCells,
  startOfLocalDay,
  toYmd,
} from '../utils/calendar'

/** 预产期模式默认小名：空名兜底，多胞胎依次追加序号 */
function buildDueNames(names: string[]): string[] {
  return names.map((name, index) => {
    const trimmed = name.trim()
    if (trimmed) {
      return trimmed
    }
    return index === 0 ? '待产宝宝' : `待产宝宝${index + 1}`
  })
}

/** 由预产期（YYYY-MM-DD）估算孕周：按 40 周妊娠倒推，用于二次确认展示 */
function estimatePregnancyWeek(daysUntilDue: number): number {
  const week = 40 - Math.ceil(daysUntilDue / 7)
  return Math.min(40, Math.max(1, week))
}

export function useBabyCreate() {
  const { setCurrentBaby } = useAppContext()
  const today = useMemo(() => startOfLocalDay(new Date()), [])
  const todayYmd = useMemo(() => toYmd(today), [today])

  const [modeSelected, setModeSelected] = useState(false)
  const [step, setStep] = useState<CreateBabyStep>(1)
  const [mode, setMode] = useState<BabyProfileMode>('born')
  const [babyNames, setBabyNames] = useState<string[]>([''])
  const [selectedDate, setSelectedDate] = useState<Date>(today)
  const [calendarMonth, setCalendarMonth] = useState<Date>(
    new Date(today.getFullYear(), today.getMonth(), 1),
  )
  const [gender, setGender] = useState<BabyGender>('female')
  const [feedingType, setFeedingType] = useState<BabyFeedingType>('breast')
  const [allergyInfo, setAllergyInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const selectedYmd = useMemo(() => toYmd(selectedDate), [selectedDate])
  const cleanNames = useMemo(
    () => babyNames.map((n) => n.trim()).filter(Boolean),
    [babyNames],
  )
  const isFutureSelected = selectedYmd > todayYmd
  /**
   * 是否可执行主操作（已出生「下一步」/ 预产期「开始孕期陪伴」）。
   * 已出生：小名必填；预产期：小名选填，恒可继续。
   */
  const canGoNext =
    mode === 'due'
      ? true
      : cleanNames.length === babyNames.length && cleanNames.length > 0
  const cells = useMemo(() => getCalendarCells(calendarMonth), [calendarMonth])

  function updateBabyName(index: number, value: string): void {
    setBabyNames((prev) =>
      prev.map((name, i) => (i === index ? value.slice(0, 32) : name)),
    )
  }

  function handleAddBaby(): void {
    if (babyNames.length >= MAX_BABY_COUNT) {
      void Taro.showToast({ title: `最多可一次添加 ${MAX_BABY_COUNT} 个宝宝`, icon: 'none' })
      return
    }
    setBabyNames((prev) => [...prev, ''])
  }

  function handleModeChange(nextMode: BabyProfileMode): void {
    if (nextMode === mode) {
      return
    }
    setMode(nextMode)
    // 预产期建档时性别常未确定，默认「暂不透露」避免误选
    if (nextMode === 'due') {
      setGender('undisclosed')
    }
    if (nextMode === 'due' && selectedYmd <= todayYmd) {
      const defaultDue = addDays(today, 7)
      setSelectedDate(defaultDue)
      setCalendarMonth(new Date(defaultDue.getFullYear(), defaultDue.getMonth(), 1))
    }
    if (nextMode === 'born' && selectedYmd > todayYmd) {
      setSelectedDate(today)
      setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1))
    }
  }

  /**
   * 创建入口前置选择：先选阶段，再进入具体建档表单。
   */
  function handleSelectMode(nextMode: BabyProfileMode): void {
    setModeSelected(true)
    setStep(1)
    handleModeChange(nextMode)
  }

  /** 表单内阶段标签（导航栏下方） */
  const stageChipLabel = useMemo(() => {
    if (!modeSelected) {
      return null
    }
    return mode === 'due' ? '当前：孕期建档' : '当前：出生后建档'
  }, [mode, modeSelected])

  /**
   * 导航返回：表单 Step2 → Step1 → 模式选择 → 有栈则 navigateBack，否则回欢迎页。
   * 避免登录后 reLaunch 到创建页时 navigateBack 报错。
   */
  const handleNavBack = useCallback((): void => {
    if (modeSelected) {
      if (step === 2) {
        setStep(1)
        return
      }
      setModeSelected(false)
      return
    }

    const stackDepth = Taro.getCurrentPages().length
    if (stackDepth > 1) {
      void Taro.navigateBack()
      return
    }
    void Taro.reLaunch({ url: '/pages/welcome/index' })
  }, [modeSelected, step])

  async function handleSelectDate(cell: CalendarCell): Promise<void> {
    if (mode === 'due' && cell.ymd < todayYmd) {
      void Taro.showToast({ title: '预产期不能早于今天', icon: 'none' })
      return
    }

    setSelectedDate(cell.date)
    setCalendarMonth(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1))

    if (mode === 'due' && cell.ymd >= todayYmd) {
      const days = Math.max(
        0,
        Math.ceil((cell.date.getTime() - today.getTime()) / 86400000),
      )
      const pregnancyWeek = estimatePregnancyWeek(days)
      const ok = await Taro.showModal({
        title: '确认预产期',
        content: `预产期：${cell.date.getFullYear()}年${cell.date.getMonth() + 1}月${cell.date.getDate()}日\n约孕 ${pregnancyWeek} 周 · 宝宝预计还有 ${days} 天出生`,
        confirmText: '确认',
        cancelText: '重选',
      })
      if (!ok.confirm) {
        setSelectedDate(selectedDate)
      }
    }
  }

  /** 主按钮：已出生进入 Step2；预产期单步直接提交 */
  function goNext(): void {
    if (mode === 'due') {
      void submit()
      return
    }
    if (!canGoNext) {
      void Taro.showToast({ title: '请先填写宝宝小名', icon: 'none' })
      return
    }
    if (isFutureSelected) {
      void Taro.showToast({
        title: '如果宝宝尚未出生，请切换预产期模式',
        icon: 'none',
      })
      return
    }
    setStep(2)
  }

  async function submit(): Promise<void> {
    if (submitting) {
      return
    }
    // 已出生小名必填；预产期空名由默认名兜底
    if (mode === 'born' && !canGoNext) {
      setStep(1)
      void Taro.showToast({ title: '请先填写宝宝小名', icon: 'none' })
      return
    }

    const finalNames = mode === 'due' ? buildDueNames(babyNames) : cleanNames

    const payload: CreateBabyPayload =
      mode === 'born'
        ? {
            mode,
            babies: finalNames.map((name) => ({ name })),
            gender,
            birthDate: selectedYmd,
            feedingType,
            allergyInfo: allergyInfo.trim() || undefined,
          }
        : {
            // 预产期不收集喂养/过敏
            mode,
            babies: finalNames.map((name) => ({ name })),
            gender,
            expectedDate: selectedYmd,
          }

    try {
      setSubmitting(true)
      const result = await createBabyProfile(payload)
      const firstBaby = result.babies[0]
      if (firstBaby) {
        await applyCreatedBaby(firstBaby.id, firstBaby.name)
      }
      void Taro.showToast({
        title: mode === 'due' ? '已开启孕期陪伴' : '创建成功',
        icon: 'success',
        duration: 900,
      })
      setTimeout(() => {
        void Taro.switchTab({ url: '/pages/index/index' })
      }, 500)
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * 创建成功后回填完整当前宝宝状态：
   * 拉单档案补齐 profileMode / expectedDate / pregnancyWeek，避免首屏误判模式。
   * 拉取失败时回退到基础字段（仍带 profileMode）。
   */
  async function applyCreatedBaby(babyId: string, fallbackName: string): Promise<void> {
    try {
      const profile = await getBabyProfile(babyId)
      const next: CurrentBabyState = {
        id: profile.id,
        name: profile.name,
        gender: profile.gender,
        profileMode: profile.profileMode ?? mode,
        expectedDate: profile.expectedDate ?? null,
        daysUntilDue: profile.daysUntilDue ?? null,
        pregnancyWeek: profile.pregnancyWeek ?? null,
        dueAgeLabel: profile.dueAgeLabel ?? null,
        weekNumber: profile.birthDate ? 0 : undefined,
        dayInWeek: profile.birthDate ? 0 : undefined,
        daysSinceBirth: profile.birthDate ? 0 : undefined,
      }
      setCurrentBaby(next)
    } catch {
      setCurrentBaby({
        id: babyId,
        name: fallbackName,
        gender,
        profileMode: mode,
      })
    }
  }

  return {
    modeSelected,
    stageChipLabel,
    handleNavBack,
    step,
    setStep,
    mode,
    gender,
    setGender,
    feedingType,
    setFeedingType,
    babyNames,
    allergyInfo,
    setAllergyInfo,
    submitting,
    selectedYmd,
    isFutureSelected,
    canGoNext,
    cells,
    calendarMonth,
    setCalendarMonth,
    updateBabyName,
    handleAddBaby,
    handleModeChange,
    handleSelectMode,
    handleSelectDate,
    goNext,
    submit,
  }
}
