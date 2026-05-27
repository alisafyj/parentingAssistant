/**
 * 辅食搭建器游客态示例数据。
 */
import type {
  FoodItemView,
  MealPlanItemView,
  SolidFoodTrialDetailView,
  SolidFoodTrialFilter,
  SolidFoodTrialRecordsView,
  SolidFoodWeeklyPlanView,
} from '../../../api/nutrition'

function buildDate(offset: number): { date: Date; ymd: string } {
  const now = new Date()
  const weekday = now.getDay()
  const diff = weekday === 0 ? -6 : 1 - weekday
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff + offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return { date, ymd: `${date.getFullYear()}-${month}-${day}` }
}

function samplePlan(id: string, offset: number, foodName: string, isNewFood: boolean): MealPlanItemView {
  const { date, ymd } = buildDate(offset)
  return {
    id,
    planDate: ymd,
    weekdayLabel: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()],
    mealType: 'morning_snack',
    mealTypeLabel: '上午加餐',
    foodName,
    foodItemId: id,
    category: 'vegetable',
    categoryLabel: '蔬菜',
    stageLabel: '细腻泥糊',
    introTip: '蒸熟后打成细腻泥状，与熟悉的米粉混合喂养。',
    ingredients: [{ name: foodName, grams: 15 }],
    amount: 15,
    status: offset < 2 ? 'eaten' : 'planned',
    source: 'generated',
    isNewFood,
    reaction: offset < 2 ? 'none' : null,
    reactionNote: null,
    eatenAt: offset < 2 ? new Date().toISOString() : null,
    feedingRecordId: offset < 2 ? `guest-feed-${id}` : null,
    note: isNewFood ? '新食物排敏日，请少量尝试并观察反应。' : '熟悉食材复习日。',
  }
}

export function createGuestSolidFoodPlan(): SolidFoodWeeklyPlanView {
  const plans = [
    samplePlan('rice', 0, '高铁米粉', true),
    samplePlan('rice-2', 1, '高铁米粉', false),
    samplePlan('carrot', 2, '胡萝卜泥', true),
    samplePlan('carrot-2', 3, '胡萝卜泥', false),
    samplePlan('pumpkin', 4, '南瓜泥', true),
    samplePlan('pumpkin-2', 5, '南瓜泥', false),
    samplePlan('banana', 6, '香蕉泥', true),
  ]
  const today = buildDate(2).ymd
  return {
    baby: {
      id: 'guest-baby',
      name: '小汤圆',
      gender: 'female',
      ageMonth: 6,
      weekNumber: 24,
      dayInWeek: 3,
      daysSinceBirth: 168,
      ageLabel: '6个月第1周',
    },
    week: {
      startDate: buildDate(0).ymd,
      endDate: buildDate(6).ymd,
      title: '本周辅食计划',
      description: '按月龄推荐单一食材排敏，记录每次宝宝反应。',
    },
    days: Array.from({ length: 7 }, (_, index) => {
      const { date, ymd } = buildDate(index)
      const dayPlans = plans.filter((plan) => plan.planDate === ymd)
      return {
        date: ymd,
        weekdayLabel: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()],
        dayOfMonth: date.getDate(),
        isToday: ymd === today,
        hasNewFood: dayPlans.some((plan) => plan.isNewFood),
        hasEaten: dayPlans.some((plan) => plan.status === 'eaten'),
      }
    }),
    progress: {
      plannedCount: plans.length,
      eatenCount: 2,
      newFoodCount: 4,
      triedFoodCount: 2,
      pausedCount: 0,
      abnormalCount: 0,
    },
    tips: ['胡萝卜需蒸熟后打成细腻泥状，与米粉混合喂养。'],
    todayPlan: plans[2],
    plans,
  }
}

export const GUEST_FOOD_ITEMS: FoodItemView[] = [
  {
    id: 'rice',
    name: '强化铁米粉',
    category: 'grain',
    categoryLabel: '谷物主食',
    minAgeMonth: 4,
    maxAgeMonth: 12,
    stage: 'puree',
    stageLabel: '细腻泥糊',
    allergenLevel: 'low',
    allergenLabel: '低敏',
    imageUrl: null,
    introTip: '从稀糊开始，少量尝试。',
    triedCount: 3,
    lastReaction: 'none',
  },
  {
    id: 'carrot',
    name: '胡萝卜泥',
    category: 'vegetable',
    categoryLabel: '蔬菜',
    minAgeMonth: 5,
    maxAgeMonth: 12,
    stage: 'puree',
    stageLabel: '细腻泥糊',
    allergenLevel: 'low',
    allergenLabel: '低敏',
    imageUrl: null,
    introTip: '蒸软后打泥，初次 1-2 勺。',
    triedCount: 0,
    lastReaction: null,
  },
]

const GUEST_TRIAL_LIST = [
  {
    foodKey: 'rice',
    foodItemId: 'rice',
    foodName: '高铁米粉',
    category: 'grain' as const,
    categoryLabel: '谷物主食',
    coverUrl: null,
    trialCount: 2,
    firstTriedAt: buildDate(0).date.toISOString(),
    lastTriedAt: buildDate(1).date.toISOString(),
    lastReaction: 'none' as const,
    lastReactionLabel: '无异常',
    safetyStatus: 'safe' as const,
    hasPhoto: false,
    latestPhotoUrl: null,
    autoPlanEligible: true,
  },
  {
    foodKey: 'carrot',
    foodItemId: 'carrot',
    foodName: '胡萝卜泥',
    category: 'vegetable' as const,
    categoryLabel: '蔬菜',
    coverUrl: null,
    trialCount: 1,
    firstTriedAt: buildDate(0).date.toISOString(),
    lastTriedAt: buildDate(0).date.toISOString(),
    lastReaction: 'none' as const,
    lastReactionLabel: '无异常',
    safetyStatus: 'safe' as const,
    hasPhoto: false,
    latestPhotoUrl: null,
    autoPlanEligible: true,
  },
]

export function createGuestTrialRecords(
  filter: SolidFoodTrialFilter = 'all',
): SolidFoodTrialRecordsView {
  const list =
    filter === 'all'
      ? GUEST_TRIAL_LIST
      : filter === 'safe'
        ? GUEST_TRIAL_LIST
        : []
  return {
    baby: {
      id: 'guest-baby',
      name: '小汤圆',
      ageMonth: 6,
      ageLabel: '6个月第1周',
    },
    summary: {
      totalFoodCount: GUEST_TRIAL_LIST.length,
      weekNewFoodCount: 2,
      pausedCount: 0,
      abnormalCount: 0,
    },
    list,
    total: list.length,
    page: 1,
    pageSize: 50,
  }
}

export function createGuestTrialDetail(foodKey: string): SolidFoodTrialDetailView {
  const item = GUEST_TRIAL_LIST.find((entry) => entry.foodKey === foodKey) ?? GUEST_TRIAL_LIST[0]
  return {
    foodKey: item.foodKey,
    foodItemId: item.foodItemId,
    foodName: item.foodName,
    categoryLabel: item.categoryLabel,
    stageLabel: '细腻泥糊',
    allergenLabel: '低敏',
    coverUrl: null,
    safetyStatus: item.safetyStatus,
    trialCount: item.trialCount,
    firstTriedAt: item.firstTriedAt,
    lastTriedAt: item.lastTriedAt,
    autoPlanEligible: item.autoPlanEligible,
    introTip: '示例数据：登录后可查看真实排敏记录。',
    prepareMethod: null,
    attempts: [
      {
        id: `${item.foodKey}-attempt-1`,
        eatenAt: item.lastTriedAt,
        weekdayLabel: '周一',
        reaction: item.lastReaction,
        reactionLabel: item.lastReactionLabel,
        reactionNote: null,
        grams: 15,
        spoons: null,
        note: '示例打卡记录',
        isNewFood: true,
        photoUrl: null,
        photoNote: null,
        photoTakenAt: null,
        feedingRecordId: null,
        source: 'plan',
        planDate: buildDate(0).ymd,
      },
    ],
  }
}
