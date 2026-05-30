/**
 * 早教顶栏宝宝信息：优先周计划接口，否则用 Context 缓存（与首页/成长一致）。
 */
import type { WeeklyPlanView } from '../../../api/education'
import type { BabyGender } from '../../../api/baby'
import type { CurrentBabyState } from '../../../types/user'

export interface EarlyEduStatusBarBaby {
  id: string
  name: string
  ageLabel: string
  daysSinceBirth: number
  gender: BabyGender
}

export function resolveEarlyEduStatusBarBaby(
  weeklyPlan: WeeklyPlanView | null,
  currentBaby: CurrentBabyState | null,
): EarlyEduStatusBarBaby | null {
  if (weeklyPlan?.baby) {
    return {
      id: weeklyPlan.baby.id,
      name: weeklyPlan.baby.name,
      ageLabel: weeklyPlan.baby.ageLabel,
      daysSinceBirth: weeklyPlan.baby.daysSinceBirth,
      gender: weeklyPlan.baby.gender,
    }
  }

  if (!currentBaby?.id) {
    return null
  }

  const profileMode = currentBaby.profileMode ?? 'born'
  const ageLabel =
    profileMode === 'due'
      ? (currentBaby.dueAgeLabel ??
        `孕 ${currentBaby.pregnancyWeek ?? currentBaby.weekNumber ?? 0} 周`)
      : currentBaby.weekNumber !== undefined && currentBaby.dayInWeek !== undefined
        ? `第 ${currentBaby.weekNumber} 周 · 第 ${currentBaby.dayInWeek} 天`
        : '周龄加载中'

  return {
    id: currentBaby.id,
    name: currentBaby.name ?? '宝宝',
    ageLabel,
    daysSinceBirth: currentBaby.daysSinceBirth ?? 0,
    gender: currentBaby.gender ?? 'undisclosed',
  }
}
