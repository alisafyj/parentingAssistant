/**
 * 喂养弹窗 - 加载今日辅食计划（用于「从计划带入」与同步打卡）
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getSolidFoodWeeklyPlan,
  type MealPlanItemView,
  type SolidFoodWeeklyPlanView,
} from '../../../api/nutrition'
import { createGuestSolidFoodPlan } from '../solid-food/sample-solid-food'
import { toYmd } from '../utils/date'

export interface UseFeedingTodayPlanOptions {
  babyId?: string
  isGuest: boolean
  enabled: boolean
}

export function useFeedingTodayPlan({
  babyId,
  isGuest,
  enabled,
}: UseFeedingTodayPlanOptions) {
  const [weeklyPlan, setWeeklyPlan] = useState<SolidFoodWeeklyPlanView | null>(null)
  const [loading, setLoading] = useState(false)

  const loadPlan = useCallback(async () => {
    if (!enabled) {
      return
    }
    if (isGuest) {
      setWeeklyPlan(createGuestSolidFoodPlan())
      return
    }
    setLoading(true)
    try {
      const plan = await getSolidFoodWeeklyPlan(babyId)
      setWeeklyPlan(plan)
    } finally {
      setLoading(false)
    }
  }, [babyId, enabled, isGuest])

  useEffect(() => {
    void loadPlan()
  }, [loadPlan])

  const todayYmd = toYmd(new Date())

  const todayPlan = useMemo((): MealPlanItemView | null => {
    if (!weeklyPlan) {
      return null
    }
    const fromField = weeklyPlan.todayPlan
    if (fromField && fromField.planDate === todayYmd) {
      return fromField
    }
    return (
      weeklyPlan.plans.find((item) => item.planDate === todayYmd && item.status === 'planned') ??
      weeklyPlan.plans.find((item) => item.planDate === todayYmd) ??
      null
    )
  }, [todayYmd, weeklyPlan])

  const findPendingPlanForFood = useCallback(
    (foodItemId: string | null, foodName: string): MealPlanItemView | null => {
      if (!weeklyPlan) {
        return null
      }
      const normalized = foodName.trim()
      return (
        weeklyPlan.plans.find(
          (plan) =>
            plan.planDate === todayYmd &&
            plan.status === 'planned' &&
            (plan.foodItemId === foodItemId ||
              plan.foodName === normalized ||
              (foodItemId && plan.foodItemId === foodItemId)),
        ) ?? null
      )
    },
    [todayYmd, weeklyPlan],
  )

  return {
    todayPlan,
    loading,
    reload: loadPlan,
    findPendingPlanForFood,
  }
}
