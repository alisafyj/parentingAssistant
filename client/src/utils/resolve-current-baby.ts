/**
 * 校验并解析当前宝宝：本地缓存的 babyId 若已失效，回退到服务端列表第一项。
 */
import { listBabies, type BabyListItem } from '../api/baby'
import type { CurrentBabyState } from '../types/user'

export interface ResolvedCurrentBaby {
  baby: BabyListItem
  state: CurrentBabyState
  /** 本地缓存 babyId 已失效，发生了自动切换 */
  fallbackFromStale: boolean
}

function toCurrentBabyState(
  baby: BabyListItem,
  previous?: CurrentBabyState | null,
): CurrentBabyState {
  return {
    id: baby.id,
    name: baby.name,
    gender: baby.gender,
    profileMode: baby.profileMode ?? (baby.birthDate ? 'born' : 'due'),
    expectedDate: baby.expectedDate ?? null,
    daysUntilDue: baby.daysUntilDue ?? null,
    pregnancyWeek: baby.pregnancyWeek ?? null,
    dueAgeLabel: baby.dueAgeLabel ?? null,
    weekNumber: previous?.id === baby.id ? previous.weekNumber : undefined,
    dayInWeek: previous?.id === baby.id ? previous.dayInWeek : undefined,
    daysSinceBirth: previous?.id === baby.id ? previous.daysSinceBirth : undefined,
  }
}

/** 拉取宝宝列表并解析当前应使用的宝宝 */
export async function resolveCurrentBaby(
  currentBaby: CurrentBabyState | null | undefined,
): Promise<ResolvedCurrentBaby | null> {
  const babies = await listBabies()
  if (babies.length === 0) {
    return null
  }

  const matched = currentBaby?.id
    ? babies.find((baby) => baby.id === currentBaby.id)
    : undefined
  const baby = matched ?? babies[0]

  return {
    baby,
    state: toCurrentBabyState(baby, currentBaby),
    fallbackFromStale: Boolean(currentBaby?.id && baby.id !== currentBaby.id),
  }
}
