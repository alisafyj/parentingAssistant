/**
 * 宝宝档案模式判定：出生日期优先于 profileMode 缓存（转出生后避免仍显示待产 UI）。
 */
import type { BabyListItem, BabyProfileMode } from '../api/baby'
import type { CurrentBabyState } from '../types/user'

type ProfileBabyLike = Pick<
  BabyListItem,
  'profileMode' | 'birthDate' | 'expectedDate'
> | null | undefined

/** 列表 / Context 通用：是否应按预产期模式展示 */
export function isDueProfileBaby(baby: ProfileBabyLike): boolean {
  if (!baby) {
    return false
  }
  if (baby.birthDate) {
    return false
  }
  if (baby.profileMode === 'due') {
    return true
  }
  return Boolean(baby.expectedDate)
}

/** 解析最终 profileMode */
export function resolveProfileMode(baby: ProfileBabyLike): BabyProfileMode {
  return isDueProfileBaby(baby) ? 'due' : 'born'
}

/** 早教 Tab 文案 */
export function resolveEarlyEduTabLabel(baby: ProfileBabyLike): '陪伴' | '早教' {
  return isDueProfileBaby(baby) ? '陪伴' : '早教'
}

/** 根据「出生第 N 天」反推出生日期（仅用于接口未下发生日时的 Context 标记） */
export function approximateBirthDateFromDays(daysSinceBirth: number): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - Math.max(0, daysSinceBirth))
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 将列表项合并进 CurrentBabyState（保留已有周龄缓存） */
export function mergeListBabyToCurrentState(
  baby: BabyListItem,
  previous?: CurrentBabyState | null,
): CurrentBabyState {
  const profileMode = resolveProfileMode(baby)
  return {
    id: baby.id,
    name: baby.name,
    gender: baby.gender,
    profileMode,
    birthDate: baby.birthDate ?? null,
    expectedDate: baby.expectedDate ?? null,
    daysUntilDue: baby.daysUntilDue ?? null,
    pregnancyWeek: baby.pregnancyWeek ?? null,
    dueAgeLabel: baby.dueAgeLabel ?? null,
    weekNumber: previous?.id === baby.id ? previous.weekNumber : undefined,
    dayInWeek: previous?.id === baby.id ? previous.dayInWeek : undefined,
    daysSinceBirth: previous?.id === baby.id ? previous.daysSinceBirth : undefined,
  }
}
