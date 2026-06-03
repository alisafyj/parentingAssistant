/**
 * 亲子游戏本地收藏（按宝宝维度存 Storage，非打卡、不同步服务端）。
 */
import Taro from '@tarojs/taro'

const STORAGE_KEY = 'xz_education_game_favorites_v1'

export interface EducationGameFavoriteSnapshot {
  gameId: string
  title: string
  moduleLabel: string
  coverImage?: string | null
  savedAt: string
}

type FavoritesByBaby = Record<string, EducationGameFavoriteSnapshot[]>

function readAll(): FavoritesByBaby {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY)
    if (!raw) {
      return {}
    }
    const parsed = JSON.parse(String(raw)) as FavoritesByBaby
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAll(data: FavoritesByBaby): void {
  Taro.setStorageSync(STORAGE_KEY, JSON.stringify(data))
}

export function listEducationGameFavorites(
  babyId: string | undefined,
): EducationGameFavoriteSnapshot[] {
  if (!babyId) {
    return []
  }
  return readAll()[babyId] ?? []
}

export function isEducationGameFavorite(
  babyId: string | undefined,
  gameId: string,
): boolean {
  if (!babyId) {
    return false
  }
  return listEducationGameFavorites(babyId).some((item) => item.gameId === gameId)
}

/** @returns 切换后是否为收藏状态 */
export function toggleEducationGameFavorite(
  babyId: string,
  snapshot: Omit<EducationGameFavoriteSnapshot, 'savedAt'>,
): boolean {
  const all = readAll()
  const list = all[babyId] ?? []
  const index = list.findIndex((item) => item.gameId === snapshot.gameId)
  if (index >= 0) {
    list.splice(index, 1)
    all[babyId] = list
    writeAll(all)
    return false
  }
  all[babyId] = [
    {
      ...snapshot,
      savedAt: new Date().toISOString(),
    },
    ...list,
  ]
  writeAll(all)
  return true
}
