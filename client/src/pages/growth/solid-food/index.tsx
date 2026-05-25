/**
 * 本周辅食计划页面。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import {
  eatSolidFoodPlan,
  generateSolidFoodWeeklyPlan,
  getSolidFoodWeeklyPlan,
  listSolidFoodItems,
  listTriedSolidFoods,
  type FoodItemView,
  type SolidFoodReaction,
  type SolidFoodWeeklyPlanView,
} from '../../../api/nutrition'
import { useAppContext } from '../../../context/AppContext'
import { FoodLibraryDrawer } from './components/FoodLibraryDrawer'
import { FoodAvatar } from './components/FoodAvatar'
import { SolidFoodPlanCard } from './components/SolidFoodPlanCard'
import { buildPlanByDate, extractFoodNames } from './food-avatar'
import styles from './index.module.scss'
import { GUEST_FOOD_ITEMS, createGuestSolidFoodPlan } from './sample-solid-food'

interface InputEvent {
  detail: {
    value: string
  }
}

export default function SolidFoodPage() {
  const { currentBaby, isGuest, setCurrentBaby } = useAppContext()
  const [plan, setPlan] = useState<SolidFoodWeeklyPlanView | null>(null)
  const [foods, setFoods] = useState<FoodItemView[]>([])
  const [triedFoods, setTriedFoods] = useState<FoodItemView[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedReaction, setSelectedReaction] = useState<SolidFoodReaction>('none')
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)

  const babyId = currentBaby?.id

  const requireLogin = useCallback((): boolean => {
    if (!isGuest) {
      return false
    }
    void Taro.showModal({
      title: '登录后解锁辅食计划',
      content: '登录后可生成专属排敏计划、保存宝宝反应并同步到喂养记录。',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          void Taro.reLaunch({ url: '/pages/welcome/index' })
        }
      },
    })
    return true
  }, [isGuest])

  const loadFoods = useCallback(async () => {
    if (isGuest) {
      setFoods(GUEST_FOOD_ITEMS)
      setTriedFoods(GUEST_FOOD_ITEMS.filter((item) => item.triedCount > 0))
      return
    }
    const [foodResult, triedResult] = await Promise.all([
      listSolidFoodItems({ babyId, keyword: keyword || undefined, pageSize: 60 }),
      listTriedSolidFoods(babyId),
    ])
    setFoods(foodResult.list)
    setTriedFoods(triedResult.list)
  }, [babyId, isGuest, keyword])

  const loadPlan = useCallback(async () => {
    if (isGuest) {
      const sample = createGuestSolidFoodPlan()
      setPlan(sample)
      setSelectedDate(sample.todayPlan?.planDate ?? sample.days[0]?.date ?? '')
      return
    }
    setLoading(true)
    try {
      const data = await getSolidFoodWeeklyPlan(babyId)
      setPlan(data)
      setSelectedDate((prev) => prev || data.todayPlan?.planDate || data.days[0]?.date || '')
      setCurrentBaby({
        id: data.baby.id,
        name: data.baby.name,
        gender: data.baby.gender,
        weekNumber: data.baby.weekNumber,
        dayInWeek: data.baby.dayInWeek,
        daysSinceBirth: data.baby.daysSinceBirth,
      })
    } finally {
      setLoading(false)
    }
  }, [babyId, isGuest, setCurrentBaby])

  useDidShow(() => {
    void loadPlan()
  })

  const currentPlan = useMemo(() => {
    if (!plan) {
      return null
    }
    return (
      plan.plans.find((item) => item.planDate === selectedDate) ??
      plan.todayPlan ??
      plan.plans[0] ??
      null
    )
  }, [plan, selectedDate])

  const planByDate = useMemo(() => buildPlanByDate(plan?.plans ?? []), [plan])

  const handleSelectDay = useCallback((date: string) => {
    setSelectedDate(date)
  }, [])

  const handleReaction = useCallback((reaction: SolidFoodReaction) => {
    setSelectedReaction(reaction)
  }, [])

  const handleEat = useCallback(async () => {
    if (!currentPlan || requireLogin()) {
      return
    }
    const result = await eatSolidFoodPlan(currentPlan.id, {
      reaction: selectedReaction,
      grams: currentPlan.amount ?? undefined,
      eatenAt: new Date().toISOString(),
    })
    void Taro.showToast({ title: '已记录到喂养', icon: 'success' })
    if (result.showMedicalTip) {
      void Taro.showModal({
        title: '建议暂停该食物',
        content: '已记录异常反应。若症状明显或持续，请及时咨询医生。',
        showCancel: false,
      })
    }
    await loadPlan()
  }, [currentPlan, loadPlan, requireLogin, selectedReaction])

  const handleGenerate = useCallback(async () => {
    if (requireLogin()) {
      return
    }
    const data = await generateSolidFoodWeeklyPlan(babyId)
    setPlan(data)
    void Taro.showToast({ title: '已生成本周计划', icon: 'success' })
  }, [babyId, requireLogin])

  const handleOpenLibrary = useCallback(async () => {
    setLibraryOpen(true)
    await loadFoods()
  }, [loadFoods])

  const handleCloseLibrary = useCallback(() => {
    setLibraryOpen(false)
  }, [])

  const handleKeywordInput = useCallback((event: InputEvent) => {
    setKeyword(event.detail.value)
  }, [])

  const handleSearch = useCallback(async () => {
    await loadFoods()
  }, [loadFoods])

  const handlePhoto = useCallback(() => {
    void Taro.showToast({ title: '拍照记录将在下一阶段接入', icon: 'none' })
  }, [])

  return (
    <View className={styles.page}>
      <View className={styles.navBar}>
        <View className={styles.backButton} onClick={() => Taro.navigateBack()}>
          <Text>‹</Text>
        </View>
        <Text className={styles.navTitle}>本周辅食计划</Text>
        <Text className={styles.regenButton} onClick={() => void handleGenerate()}>
          重新生成
        </Text>
      </View>

      <View className={styles.weekCard}>
        {plan?.days.map((day) => {
          const dayPlan = planByDate.get(day.date) ?? null
          const primaryFoodName = extractFoodNames(dayPlan)[0] ?? ''
          return (
            <View
              key={day.date}
              className={`${styles.dayItem} ${selectedDate === day.date ? styles.dayActive : ''}`}
              onClick={() => handleSelectDay(day.date)}
            >
              <Text className={styles.weekday}>{day.weekdayLabel}</Text>
              <Text className={styles.dayNumber}>{day.dayOfMonth}</Text>
              {primaryFoodName ? (
                <FoodAvatar
                  name={primaryFoodName}
                  category={dayPlan?.category}
                  size='sm'
                  className={styles.dayFoodAvatar}
                />
              ) : (
                <View className={styles.dayFoodPlaceholder} />
              )}
              {day.hasNewFood ? <View className={styles.newDot} /> : null}
            </View>
          )
        })}
      </View>

      <View className={styles.legendRow}>
        <Text className={styles.dotText}>●</Text>
        <Text>标记日期表示有新食物安排</Text>
      </View>

      <ScrollView className={styles.bodyScroll} scrollY enhanced showScrollbar={false}>
        <SolidFoodPlanCard
          plan={plan}
          currentPlan={currentPlan}
          selectedReaction={selectedReaction}
          onReaction={handleReaction}
          onEat={() => void handleEat()}
          onPhoto={handlePhoto}
        />
      </ScrollView>

      <View className={styles.libraryButton} onClick={() => void handleOpenLibrary()}>
        <Text className={styles.libraryIcon}>⌕</Text>
        <View className={styles.libraryTextWrap}>
          <Text className={styles.libraryLine}>查看食物库</Text>
          <Text className={styles.libraryLine}>搜索</Text>
        </View>
      </View>

      {libraryOpen ? (
        <FoodLibraryDrawer
          keyword={keyword}
          foods={foods}
          triedFoods={triedFoods}
          onKeywordInput={handleKeywordInput}
          onSearch={() => void handleSearch()}
          onClose={handleCloseLibrary}
        />
      ) : null}

      {loading ? (
        <View className={styles.loadingLayer}>
          <Text>正在生成辅食计划...</Text>
        </View>
      ) : null}
    </View>
  )
}
