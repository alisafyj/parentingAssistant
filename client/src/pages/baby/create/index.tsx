import { Image, Input, Text, Textarea, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo, useState } from 'react'
import {
  createBabyProfile,
  type BabyFeedingType,
  type BabyGender,
  type BabyProfileMode,
  type CreateBabyPayload,
} from '../../../api/baby'
import { useAppContext } from '../../../context/AppContext'
import styles from './index.module.scss'

const CREATE_ASSET_DIR = '/assets/create'
const MAX_ALLERGY_LENGTH = 100
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

const ASSETS = {
  elephant: `${CREATE_ASSET_DIR}/icon_elephant.png`,
  boy: `${CREATE_ASSET_DIR}/icon_boy.png`,
  girl: `${CREATE_ASSET_DIR}/icon_girl.png`,
  unknown: `${CREATE_ASSET_DIR}/icon_unknown_gender.png`,
  breast: `${CREATE_ASSET_DIR}/icon_breastfeeding.png`,
  formula: `${CREATE_ASSET_DIR}/icon_formula.png`,
  mixed: `${CREATE_ASSET_DIR}/icon_mixed_combo.png`,
} as const

type Step = 1 | 2

interface CalendarCell {
  key: string
  day: number
  date: Date
  ymd: string
  inCurrentMonth: boolean
}

interface GenderOption {
  value: BabyGender
  label: string
  icon: string
}

interface FeedingOption {
  value: BabyFeedingType
  label: string
  icon: string
}

const GENDER_OPTIONS: GenderOption[] = [
  { value: 'male', label: '男宝', icon: ASSETS.boy },
  { value: 'female', label: '女宝', icon: ASSETS.girl },
  { value: 'undisclosed', label: '暂不透露', icon: ASSETS.unknown },
]

const FEEDING_OPTIONS: FeedingOption[] = [
  { value: 'breast', label: '母乳', icon: ASSETS.breast },
  { value: 'formula', label: '配方奶', icon: ASSETS.formula },
  { value: 'mixed', label: '混合喂养', icon: ASSETS.mixed },
]

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function getMonthLabel(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}

function getCalendarCells(monthDate: Date): CalendarCell[] {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const first = new Date(year, month, 1)
  const firstWeekday = first.getDay()
  const gridStart = addDays(first, -firstWeekday)

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index)
    const ymd = toYmd(date)
    return {
      key: ymd,
      day: date.getDate(),
      date,
      ymd,
      inCurrentMonth: date.getMonth() === month,
    }
  })
}

function monthsBetween(date: Date, diff: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + diff, 1)
}

function getSystemStatusBarHeight(): number {
  try {
    return Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    return 0
  }
}

export default function BabyCreatePage() {
  const { setCurrentBaby } = useAppContext()
  const today = useMemo(() => startOfLocalDay(new Date()), [])
  const todayYmd = useMemo(() => toYmd(today), [today])

  const [step, setStep] = useState<Step>(1)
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
  const statusBarHeight = useMemo(getSystemStatusBarHeight, [])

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
    if (babyNames.length >= 8) {
      void Taro.showToast({ title: '最多可一次添加 8 个宝宝', icon: 'none' })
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

  function renderProgress() {
    return (
      <View className={styles.progress}>
        <View className={styles.progressItem}>
          <View className={step === 1 ? styles.progressDotActive : styles.progressDotDone}>
            <Text>{step === 1 ? '1' : '✓'}</Text>
          </View>
          <Text className={step === 1 ? styles.progressStepActive : styles.progressStepMuted}>
            Step 1
          </Text>
          {step === 2 && <Text className={styles.progressSub}>基本信息</Text>}
        </View>
        <View className={step === 1 ? styles.progressLine : styles.progressLineActive} />
        <View className={styles.progressItem}>
          <View className={step === 2 ? styles.progressDotActive : styles.progressDotMuted}>
            <Text>2</Text>
          </View>
          <Text className={step === 2 ? styles.progressStepActive : styles.progressStepMuted}>
            Step 2
          </Text>
          {step === 2 && <Text className={styles.progressSubActive}>可选信息</Text>}
        </View>
      </View>
    )
  }

  function renderStepOne() {
    return (
      <>
        <View className={styles.card}>
          <Text className={styles.sectionTitle}>宝宝小名</Text>
          {babyNames.map((name, index) => (
            <Input
              key={`baby-name-${index}`}
              className={styles.nameInput}
              value={name}
              maxlength={32}
              placeholder={index === 0 ? '比如「小汤圆」' : `第 ${index + 1} 个宝宝小名`}
              placeholderClass={styles.inputPlaceholder}
              onInput={(e) => {
                updateBabyName(index, e.detail.value)
              }}
            />
          ))}
        </View>

        <View className={styles.card}>
          <Text className={styles.sectionTitle}>宝宝生日</Text>
          <View className={styles.segment}>
            <View
              className={mode === 'born' ? styles.segmentActive : styles.segmentItem}
              onClick={() => handleModeChange('born')}
            >
              <Text>已出生</Text>
            </View>
            <View
              className={mode === 'due' ? styles.segmentActive : styles.segmentItem}
              onClick={() => handleModeChange('due')}
            >
              <Text>预产期</Text>
            </View>
          </View>

          <View className={styles.calendar}>
            <View className={styles.calendarHeader}>
              <Text
                className={styles.monthArrow}
                onClick={() => setCalendarMonth(monthsBetween(calendarMonth, -1))}
              >
                ‹
              </Text>
              <Text className={styles.monthTitle}>{getMonthLabel(calendarMonth)}</Text>
              <Text
                className={styles.monthArrow}
                onClick={() => setCalendarMonth(monthsBetween(calendarMonth, 1))}
              >
                ›
              </Text>
            </View>
            <View className={styles.weekRow}>
              {WEEKDAYS.map((day) => (
                <Text key={day} className={styles.weekText}>
                  {day}
                </Text>
              ))}
            </View>
            <View className={styles.dateGrid}>
              {cells.map((cell) => {
                const selected = cell.ymd === selectedYmd
                return (
                  <View
                    key={cell.key}
                    className={styles.dateCell}
                    onClick={() => {
                      void handleSelectDate(cell)
                    }}
                  >
                    <Text
                      className={[
                        styles.dateText,
                        !cell.inCurrentMonth ? styles.dateTextMuted : '',
                        selected ? styles.dateTextSelected : '',
                      ].join(' ')}
                    >
                      {cell.day}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {mode === 'born' && isFutureSelected ? (
            <View className={styles.tipBar}>
              <Text className={styles.tipIcon}>♧</Text>
              <Text className={styles.tipText}>
                宝宝今天出生了吗？如果尚未出生，建议切换到「预产期」模式哦～
              </Text>
              <Text className={styles.tipLink} onClick={() => handleModeChange('due')}>
                [ 切换预产期模式 ]
              </Text>
            </View>
          ) : (
            <View className={styles.tipBar}>
              <Text className={styles.tipIcon}>♧</Text>
              <Text className={styles.tipText}>
                宝宝今天出生了吗？如果尚未出生，建议切换到「预产期」模式哦～
              </Text>
              <Text className={styles.tipLink} onClick={() => handleModeChange('due')}>
                [ 切换预产期模式 ]
              </Text>
            </View>
          )}
        </View>

        <View className={styles.genderBlock}>
          <Text className={styles.sectionTitle}>宝宝性别</Text>
          <View className={styles.genderList}>
            {GENDER_OPTIONS.map((item) => (
              <View
                key={item.value}
                className={gender === item.value ? styles.genderCardActive : styles.genderCard}
                onClick={() => setGender(item.value)}
              >
                <Image className={styles.genderIcon} src={item.icon} mode="aspectFit" />
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className={styles.addBaby} onClick={handleAddBaby}>
          <Text className={styles.addBabyPlus}>＋</Text>
          <Text>添加另一个宝宝（双胞胎 / 多胞胎）</Text>
        </View>

        <View
          className={canGoNext ? styles.primaryButton : styles.primaryButtonDisabled}
          onClick={goNext}
        >
          <Text>下一步</Text>
        </View>
      </>
    )
  }

  function renderStepTwo() {
    return (
      <>
        <View className={styles.card}>
          <View className={styles.cardTitleRow}>
            <Text className={styles.cardTitleIcon}>♙</Text>
            <Text className={styles.cardTitle}>喂养方式</Text>
          </View>
          <View className={styles.feedingList}>
            {FEEDING_OPTIONS.map((item) => (
              <View
                key={item.value}
                className={
                  feedingType === item.value ? styles.feedingCardActive : styles.feedingCard
                }
                onClick={() => setFeedingType(item.value)}
              >
                <Image className={styles.feedingIcon} src={item.icon} mode="aspectFit" />
                <Text className={styles.feedingLabel}>{item.label}</Text>
                <View className={styles.radioOuter}>
                  {feedingType === item.value && <View className={styles.radioInner} />}
                </View>
              </View>
            ))}
          </View>
        </View>

        <View className={styles.card}>
          <View className={styles.cardTitleRow}>
            <Text className={styles.cardTitleIcon}>ⓘ</Text>
            <Text className={styles.cardTitle}>过敏史</Text>
          </View>
          <View className={styles.textareaWrap}>
            <Textarea
              className={styles.textarea}
              value={allergyInfo}
              maxlength={MAX_ALLERGY_LENGTH}
              placeholder="如：牛奶蛋白过敏"
              placeholderClass={styles.inputPlaceholder}
              onInput={(e) => setAllergyInfo(e.detail.value.slice(0, MAX_ALLERGY_LENGTH))}
            />
            <Text className={styles.counter}>
              {allergyInfo.length}/{MAX_ALLERGY_LENGTH}
            </Text>
          </View>
        </View>

        <View className={styles.optionalTip}>
          <Text className={styles.optionalIcon}>ⓘ</Text>
          <Text>以上信息为选填，可稍后在设置中完善</Text>
        </View>

        <View className={styles.bottomActions}>
          <View className={styles.secondaryButton} onClick={() => setStep(1)}>
            <Text>上一步</Text>
          </View>
          <View className={styles.finishButton} onClick={() => void submit()}>
            <Text>{submitting ? '创建中...' : '已完成，开始体验'}</Text>
          </View>
        </View>
      </>
    )
  }

  return (
    <View className={styles.page}>
      <View className={styles.nav} style={{ paddingTop: `${statusBarHeight}px` }}>
        <Text
          className={styles.back}
          onClick={() => {
            void Taro.navigateBack()
          }}
        >
          ‹
        </Text>
        <Text className={styles.title}>创建宝宝档案</Text>
        <Image className={styles.elephant} src={ASSETS.elephant} mode="aspectFit" />
      </View>

      <View className={styles.content}>
        {renderProgress()}
        {step === 1 ? renderStepOne() : renderStepTwo()}
      </View>
    </View>
  )
}
