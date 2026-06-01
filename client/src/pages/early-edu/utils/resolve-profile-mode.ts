/**
 * 早教页档案模式解析：出生日期优先，周计划 mode 作辅助。
 */
import type { WeeklyPlanView } from '../../../api/education'
import type { BabyProfileMode, CurrentBabyState } from '../../../types/user'
import { isDueProfileBaby, resolveProfileMode } from '../../../utils/baby-profile-mode'

export function resolveEarlyEduProfileMode(
  currentBaby: CurrentBabyState | null | undefined,
  weeklyPlan: WeeklyPlanView | null | undefined,
): BabyProfileMode {
  if (currentBaby?.birthDate) {
    return 'born'
  }
  if (isDueProfileBaby(currentBaby)) {
    return 'due'
  }
  if (weeklyPlan?.mode === 'due') {
    return 'due'
  }
  if (weeklyPlan?.mode === 'born') {
    return 'born'
  }
  return resolveProfileMode(currentBaby)
}

export function isDueEarlyEduProfile(
  currentBaby: CurrentBabyState | null | undefined,
  weeklyPlan: WeeklyPlanView | null | undefined,
): boolean {
  return resolveEarlyEduProfileMode(currentBaby, weeklyPlan) === 'due'
}
