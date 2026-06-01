/**
 * 早教页档案模式解析：与首页一致，避免 profileMode 未写入 Context 时误用出生后 Tab。
 */
import type { WeeklyPlanView } from '../../../api/education'
import type { BabyProfileMode, CurrentBabyState } from '../../../types/user'

export function resolveEarlyEduProfileMode(
  currentBaby: CurrentBabyState | null | undefined,
  weeklyPlan: WeeklyPlanView | null | undefined,
): BabyProfileMode {
  if (currentBaby?.profileMode === 'due') {
    return 'due'
  }
  if (weeklyPlan?.mode === 'due') {
    return 'due'
  }
  if (currentBaby?.profileMode === 'born') {
    return 'born'
  }
  if (weeklyPlan?.mode === 'born') {
    return 'born'
  }

  const hasDueSignals = Boolean(
    currentBaby?.expectedDate ||
      currentBaby?.pregnancyWeek != null ||
      currentBaby?.daysUntilDue != null ||
      currentBaby?.dueAgeLabel,
  )
  if (hasDueSignals) {
    return 'due'
  }

  return 'born'
}

export function isDueEarlyEduProfile(
  currentBaby: CurrentBabyState | null | undefined,
  weeklyPlan: WeeklyPlanView | null | undefined,
): boolean {
  return resolveEarlyEduProfileMode(currentBaby, weeklyPlan) === 'due'
}
