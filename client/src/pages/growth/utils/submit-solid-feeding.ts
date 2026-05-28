/**
 * 辅食喂养记录提交：自定义食物入库、计划同步、排敏写入
 */
import Taro from '@tarojs/taro'
import { createFeedingRecord, type CreateFeedingRecordPayload } from '../../../api/growth'
import {
  createCustomSolidFood,
  eatSolidFoodPlan,
  listSolidFoodItems,
  logRetroactiveTrial,
  type FoodItemView,
} from '../../../api/nutrition'
import type { FeedingFormState, FeedingModalMode } from '../types'
import { combineLocalDateTime, numberOrUndefined } from './date'
import { buildFeedingSubmitResult } from './feeding-submit'

export interface SubmitSolidFeedingOptions {
  babyId: string
  form: FeedingFormState
  mode: FeedingModalMode
  isGuest: boolean
  foods: FoodItemView[]
  now?: Date
}

function resolveFoodMeta(
  foodItemId: string | null,
  foods: FoodItemView[],
): FoodItemView | undefined {
  if (!foodItemId) {
    return undefined
  }
  return foods.find((item) => item.id === foodItemId)
}

async function resolveTriedCount(
  babyId: string,
  foodItemId: string,
  foods: FoodItemView[],
): Promise<number> {
  const cached = resolveFoodMeta(foodItemId, foods)
  if (cached) {
    return Number(cached.triedCount) || 0
  }
  const result = await listSolidFoodItems({ babyId, pageSize: 80 })
  const matched = result.list.find((item) => item.id === foodItemId)
  return Number(matched?.triedCount) || 0
}

function confirmModal(options: {
  title: string
  content: string
  confirmText?: string
  cancelText?: string
}): Promise<boolean> {
  return new Promise((resolve) => {
    void Taro.showModal({
      title: options.title,
      content: options.content,
      confirmText: options.confirmText ?? '确定',
      cancelText: options.cancelText ?? '取消',
      success: (res) => resolve(Boolean(res.confirm)),
      fail: () => resolve(false),
    })
  })
}

/** 提交辅食喂养记录，含计划同步与排敏联动 */
export async function submitSolidFeedingRecord(
  options: SubmitSolidFeedingOptions,
): Promise<boolean> {
  const { babyId, form, mode, isGuest, foods, now = new Date() } = options
  const baseResult = buildFeedingSubmitResult(form, now, mode)
  if (!baseResult.ok) {
    void Taro.showToast({ title: baseResult.message, icon: 'none' })
    return false
  }

  const eatenAt = baseResult.payload.startTime
  const grams = numberOrUndefined(form.grams)
  const spoons = numberOrUndefined(form.spoons)
  const note = form.note.trim() || undefined

  if (isGuest) {
    void Taro.showToast({ title: '游客模式仅演示，请登录后保存', icon: 'none' })
    return false
  }

  let foodItemId = form.foodItemId
  if (form.solidFoodSource === 'custom') {
    const custom = await createCustomSolidFood({
      babyId,
      name: form.foodName.trim(),
    })
    foodItemId = custom.food.id
    if (custom.created) {
      void Taro.showToast({ title: '已加入食物库', icon: 'none' })
    }
  }

  if (!foodItemId) {
    void Taro.showToast({ title: '请选择食物或保存自定义名称', icon: 'none' })
    return false
  }

  const triedCount = await resolveTriedCount(babyId, foodItemId, foods)
  const isNewFood = triedCount === 0

  if (isNewFood && !form.mealPlanId) {
    const proceed = await confirmModal({
      title: '新食物排敏',
      content:
        '这是宝宝首次尝试该食物，保存后将同步写入排敏记录。如需记录具体反应，保存后可前往辅食页补充。',
      confirmText: '保存并同步',
      cancelText: '取消',
    })
    if (!proceed) {
      return false
    }
  }

  if (form.mealPlanId) {
    await eatSolidFoodPlan(form.mealPlanId, {
      eatenAt,
      grams,
      spoons,
      note,
    })
    if (isNewFood) {
      await promptOpenSolidFoodPage()
    } else {
      void Taro.showToast({ title: '已同步今日计划', icon: 'success' })
    }
    return true
  }

  if (isNewFood) {
    await logRetroactiveTrial({
      babyId,
      foodItemId,
      eatenAt,
      grams,
      spoons,
      note,
    })
    await promptOpenSolidFoodPage()
    return true
  }

  const payload: CreateFeedingRecordPayload = {
    ...baseResult.payload,
    foodDetail: {
      ...(baseResult.payload.foodDetail ?? {}),
      foodItemId,
    },
  }
  await createFeedingRecord(babyId, payload)
  void Taro.showToast({ title: '记录成功', icon: 'success' })
  return true
}

async function promptOpenSolidFoodPage(): Promise<void> {
  const open = await confirmModal({
    title: '排敏记录已同步',
    content: '可在辅食页查看排敏进度并补充宝宝反应。',
    confirmText: '前往辅食页',
    cancelText: '稍后',
  })
  void Taro.showToast({ title: '记录成功', icon: 'success' })
  if (open) {
    void Taro.navigateTo({ url: '/pages/growth/solid-food/index' })
  }
}
