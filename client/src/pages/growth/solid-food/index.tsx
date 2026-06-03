/**
 * 本周辅食计划页面。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import {
  deleteSolidFoodPlanPhoto,
  eatSolidFoodPlan,
  getSolidFoodWeeklyPlan,
  listSolidFoodItems,
  logRetroactiveTrial,
  uploadSolidFoodPlanPhoto,
  type FoodItemView,
  type SolidFoodReaction,
  type SolidFoodWeeklyPlanView,
} from '../../../api/nutrition'
import { useAppContext } from '../../../context/AppContext'
import { ApiBusinessError } from '../../../types/api'
import { isSolidFoodEligible } from '../../../utils/month-age'
import { FoodLibraryDrawer } from './components/FoodLibraryDrawer'
import { FoodAvatar } from './components/FoodAvatar'
import { LogTrialSheet } from './components/LogTrialSheet'
import { PlanPhotoSheet, type PlanPhotoTarget } from './components/PlanPhotoSheet'
import { SolidFoodPlanCard } from './components/SolidFoodPlanCard'
import { TrialDetailDrawer } from './components/TrialDetailDrawer'
import { TrialRecordsDrawer } from './components/TrialRecordsDrawer'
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
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedReaction, setSelectedReaction] = useState<SolidFoodReaction>('none')
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [trialsOpen, setTrialsOpen] = useState(false)
  const [trialDetailFoodKey, setTrialDetailFoodKey] = useState<string | null>(null)
  const [trialsRefreshKey, setTrialsRefreshKey] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [logTrialFood, setLogTrialFood] = useState<FoodItemView | null>(null)
  const [logTrialSubmitting, setLogTrialSubmitting] = useState(false)
  const [photoTarget, setPhotoTarget] = useState<PlanPhotoTarget | null>(null)
  const [photoSubmitting, setPhotoSubmitting] = useState(false)
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null)

  const babyId = currentBaby?.id
  const birthDate = currentBaby?.birthDate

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
      return
    }
    const foodResult = await listSolidFoodItems({
      babyId,
      keyword: keyword || undefined,
      pageSize: 60,
    })
    setFoods(foodResult.list)
  }, [babyId, isGuest, keyword])

  const loadPlan = useCallback(async () => {
    if (isGuest) {
      const sample = createGuestSolidFoodPlan()
      setPlan(sample)
      setBlockedMessage(null)
      setSelectedDate(sample.todayPlan?.planDate ?? sample.days[0]?.date ?? '')
      return
    }
    if (birthDate && !isSolidFoodEligible(birthDate)) {
      setPlan(null)
      setBlockedMessage('宝宝满 4 个月后再开启辅食计划更合适')
      return
    }
    setLoading(true)
    setBlockedMessage(null)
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
    } catch (err) {
      setPlan(null)
      const message =
        err instanceof ApiBusinessError
          ? err.message
          : err instanceof Error
            ? err.message
            : '辅食计划加载失败'
      setBlockedMessage(message)
    } finally {
      setLoading(false)
    }
  }, [babyId, birthDate, isGuest, setCurrentBaby])

  const refreshTrials = useCallback(() => {
    setTrialsRefreshKey((value) => value + 1)
  }, [])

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
      photoUrl: currentPlan.photoUrl ?? undefined,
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
    refreshTrials()
  }, [currentPlan, loadPlan, refreshTrials, requireLogin, selectedReaction])

  const handleOpenLibrary = useCallback(async () => {
    setLibraryOpen(true)
    await loadFoods()
  }, [loadFoods])

  const handleCloseLibrary = useCallback(() => {
    setLibraryOpen(false)
  }, [])

  const handleOpenTrials = useCallback(() => {
    setTrialsOpen(true)
  }, [])

  const handleCloseTrials = useCallback(() => {
    setTrialsOpen(false)
    setTrialDetailFoodKey(null)
  }, [])

  const handleSelectTrialFood = useCallback((foodKey: string) => {
    setTrialDetailFoodKey(foodKey)
  }, [])

  const handleBackTrialDetail = useCallback(() => {
    setTrialDetailFoodKey(null)
  }, [])

  const handleViewTrialFromLibrary = useCallback((food: FoodItemView) => {
    setLibraryOpen(false)
    setTrialsOpen(true)
    setTrialDetailFoodKey(food.id)
    refreshTrials()
  }, [refreshTrials])

  const handleOpenAllTrialsFromLibrary = useCallback(() => {
    setLibraryOpen(false)
    setTrialsOpen(true)
    setTrialDetailFoodKey(null)
    refreshTrials()
  }, [refreshTrials])

  const handleOpenLogTrial = useCallback(
    (food: FoodItemView) => {
      if (requireLogin()) {
        return
      }
      setLogTrialFood(food)
    },
    [requireLogin],
  )

  const handleCloseLogTrial = useCallback(() => {
    if (logTrialSubmitting) {
      return
    }
    setLogTrialFood(null)
  }, [logTrialSubmitting])

  const handleSubmitLogTrial = useCallback(
    async (payload: {
      eatenAt: string
      reaction: SolidFoodReaction
      grams?: number
      note?: string
    }) => {
      if (!logTrialFood || requireLogin()) {
        return
      }
      setLogTrialSubmitting(true)
      try {
        const result = await logRetroactiveTrial({
          babyId,
          foodItemId: logTrialFood.id,
          eatenAt: payload.eatenAt,
          reaction: payload.reaction,
          grams: payload.grams,
          note: payload.note,
        })
        setLogTrialFood(null)
        void Taro.showToast({
          title: result.linkedExistingPlan ? '已关联到计划并记录' : '补录成功',
          icon: 'success',
        })
        if (result.showMedicalTip) {
          void Taro.showModal({
            title: '建议暂停该食物',
            content: '已记录异常反应。若症状明显或持续，请及时咨询医生。',
            showCancel: false,
          })
        }
        await Promise.all([loadPlan(), loadFoods()])
        refreshTrials()
      } finally {
        setLogTrialSubmitting(false)
      }
    },
    [babyId, loadFoods, loadPlan, logTrialFood, refreshTrials, requireLogin],
  )

  const handleOpenFoodLibraryFromTrial = useCallback(
    async (foodItemId: string) => {
      setTrialsOpen(false)
      setTrialDetailFoodKey(null)
      setLibraryOpen(true)
      await loadFoods()
      void foodItemId
    },
    [loadFoods],
  )

  const handleKeywordInput = useCallback((event: InputEvent) => {
    setKeyword(event.detail.value)
  }, [])

  const handleSearch = useCallback(async () => {
    await loadFoods()
  }, [loadFoods])

  const handlePhoto = useCallback(() => {
    if (requireLogin()) {
      return
    }
    if (!currentPlan) {
      void Taro.showToast({ title: '当前日期暂无计划', icon: 'none' })
      return
    }
    setPhotoTarget({
      planId: currentPlan.id,
      foodName: currentPlan.foodName,
      photoUrl: currentPlan.photoUrl,
      photoNote: currentPlan.photoNote,
    })
  }, [currentPlan, requireLogin])

  const handleClosePhoto = useCallback(() => {
    if (photoSubmitting) {
      return
    }
    setPhotoTarget(null)
  }, [photoSubmitting])

  const handleOpenPhotoForPlan = useCallback(
    (payload: PlanPhotoTarget) => {
      if (requireLogin()) {
        return
      }
      setPhotoTarget(payload)
    },
    [requireLogin],
  )

  const handleSubmitPhoto = useCallback(
    async (payload: { filePath: string; note?: string }) => {
      if (!photoTarget || requireLogin()) {
        return
      }
      setPhotoSubmitting(true)
      try {
        const result = await uploadSolidFoodPlanPhoto(
          photoTarget.planId,
          payload.filePath,
          payload.note,
        )
        setPhotoTarget(null)
        void Taro.showToast({ title: '照片已保存', icon: 'success' })
        await loadPlan()
        refreshTrials()
        void result
      } finally {
        setPhotoSubmitting(false)
      }
    },
    [babyId, loadPlan, photoTarget, refreshTrials, requireLogin],
  )

  const handleDeletePhoto = useCallback(async () => {
    if (!photoTarget || requireLogin()) {
      return
    }
    setPhotoSubmitting(true)
    try {
      await deleteSolidFoodPlanPhoto(photoTarget.planId)
      setPhotoTarget(null)
      void Taro.showToast({ title: '已删除照片', icon: 'success' })
      await loadPlan()
      refreshTrials()
    } finally {
      setPhotoSubmitting(false)
    }
  }, [loadPlan, photoTarget, refreshTrials, requireLogin])

  if (blockedMessage) {
    return (
      <View className={styles.page}>
        <View className={styles.navBar}>
          <View className={styles.backButton} onClick={() => Taro.navigateBack()}>
            <Text>‹</Text>
          </View>
          <Text className={styles.navTitle}>本周辅食计划</Text>
        </View>
        <View className={styles.blockedWrap}>
          <Text className={styles.blockedTitle}>辅食计划暂未开启</Text>
          <Text className={styles.blockedDesc}>{blockedMessage}</Text>
          <View className={styles.blockedAction} onClick={() => Taro.navigateBack()}>
            <Text>返回成长页</Text>
          </View>
        </View>
      </View>
    )
  }

  return (
    <View className={styles.page}>
      <View className={styles.navBar}>
        <View className={styles.backButton} onClick={() => Taro.navigateBack()}>
          <Text>‹</Text>
        </View>
        <Text className={styles.navTitle}>本周辅食计划</Text>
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
          onOpenTrials={handleOpenTrials}
        />
      </ScrollView>

      <View className={styles.libraryButton} onClick={() => void handleOpenLibrary()}>
        <Text className={styles.libraryIcon}>⌕</Text>
        <View className={styles.libraryTextWrap}>
          <Text className={styles.libraryLine}>食物库</Text>
          <Text className={styles.libraryLine}>搜索</Text>
        </View>
      </View>

      {libraryOpen ? (
        <FoodLibraryDrawer
          keyword={keyword}
          foods={foods}
          onKeywordInput={handleKeywordInput}
          onSearch={() => void handleSearch()}
          onClose={handleCloseLibrary}
          onViewTrialRecord={handleViewTrialFromLibrary}
          onOpenAllTrials={handleOpenAllTrialsFromLibrary}
          onLogTrial={handleOpenLogTrial}
        />
      ) : null}

      <LogTrialSheet
        food={logTrialFood}
        open={Boolean(logTrialFood)}
        submitting={logTrialSubmitting}
        onClose={handleCloseLogTrial}
        onSubmit={handleSubmitLogTrial}
      />

      <PlanPhotoSheet
        target={photoTarget}
        open={Boolean(photoTarget)}
        submitting={photoSubmitting}
        onClose={handleClosePhoto}
        onSubmit={handleSubmitPhoto}
        onDelete={handleDeletePhoto}
      />

      <TrialRecordsDrawer
        babyId={babyId}
        isGuest={isGuest}
        open={trialsOpen}
        refreshKey={trialsRefreshKey}
        onClose={handleCloseTrials}
        onSelectFood={handleSelectTrialFood}
        onRequireLogin={requireLogin}
      />

      <TrialDetailDrawer
        babyId={babyId}
        isGuest={isGuest}
        foodKey={trialDetailFoodKey}
        refreshKey={trialsRefreshKey}
        onBack={handleBackTrialDetail}
        onClose={handleCloseTrials}
        onOpenFoodLibrary={handleOpenFoodLibraryFromTrial}
        onAddPhoto={handleOpenPhotoForPlan}
      />

      {loading ? (
        <View className={styles.loadingLayer}>
          <Text>正在生成辅食计划...</Text>
        </View>
      ) : null}
    </View>
  )
}
