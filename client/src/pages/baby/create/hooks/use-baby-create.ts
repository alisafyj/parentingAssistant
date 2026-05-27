/**
 * 创建宝宝档案：分步表单状态与提交
 */
import Taro from '@tarojs/taro'
import { useMemo, useState } from 'react'
import {
  createBabyProfile,
  type BabyFeedingType,
  type BabyGender,
  type BabyProfileMode,
  type CreateBabyPayload,
} from '../../../../api/baby'
import { MAX_BABY_COUNT } from '../../../../constants/baby'
import { useAppContext } from '../../../../context/AppContext'
import type { CalendarCell, CreateBabyStep } from '../types'
import {
  addDays,
  getCalendarCells,
  startOfLocalDay,
  toYmd,
} from '../utils/calendar'

export function useBabyCreate() {
  const { setCurrentBaby } = useAppContext()
  const today = useMemo(() => startOfLocalDay(new Date()), [])
  const todayYmd = useMemo(() => toYmd(today), [today])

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
  const canGoNext = cleanNames.length === babyNames.length && cleanNames.length > 0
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
      const ok = await Taro.showModal({
        title: '确认预产期',
        content: `预产期：${cell.date.getFullYear()}年${cell.date.getMonth() + 1}月${cell.date.getDate()}日\n宝宝预计还有 ${days} 天出生`,
        confirmText: '确认',
        cancelText: '重选',
      })
      if (!ok.confirm) {
        setSelectedDate(selectedDate)
      }
    }
  }

  function goNext(): void {
    if (!canGoNext) {
      void Taro.showToast({ title: '请先填写宝宝小名', icon: 'none' })
      return
    }
    if (mode === 'born' && isFutureSelected) {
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
    if (!canGoNext) {
      setStep(1)
      void Taro.showToast({ title: '请先填写宝宝小名', icon: 'none' })
      return
    }

    const payload: CreateBabyPayload = {
      mode,
      babies: cleanNames.map((name) => ({ name })),
      gender,
      feedingType,
      allergyInfo: allergyInfo.trim() || undefined,
      ...(mode === 'born'
        ? { birthDate: selectedYmd }
        : { expectedDate: selectedYmd }),
    }

    try {
      setSubmitting(true)
      const result = await createBabyProfile(payload)
      const firstBaby = result.babies[0]
      if (firstBaby) {
        setCurrentBaby({ id: firstBaby.id, name: firstBaby.name, gender })
      }
      void Taro.showToast({ title: '创建成功', icon: 'success', duration: 900 })
      setTimeout(() => {
        void Taro.switchTab({ url: '/pages/index/index' })
      }, 500)
    } finally {
      setSubmitting(false)
    }
  }

  return {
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
    handleSelectDate,
    goNext,
    submit,
  }
}
