/**
 * 胎教活动本地收藏（仅 Storage，非打卡、不同步服务端）。
 */
import Taro from '@tarojs/taro'

const STORAGE_KEY = 'xz_prenatal_edu_favorites_v1'

/** 收藏快照：便于列表展示，无需再请求详情 */
export interface PrenatalEduFavoriteSnapshot {
  code: string
  title: string
  type: string
  durationMin: number
  coverImage?: string
  savedAt: string
}

type FavoritesByBaby = Record<string, PrenatalEduFavoriteSnapshot[]>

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

export function listPrenatalEduFavorites(
  babyId: string | undefined,
): PrenatalEduFavoriteSnapshot[] {
  if (!babyId) {
    return []
  }
  return readAll()[babyId] ?? []
}

export function isPrenatalEduFavorite(
  babyId: string | undefined,
  code: string,
): boolean {
  if (!babyId) {
    return false
  }
  return listPrenatalEduFavorites(babyId).some((item) => item.code === code)
}

/** @returns 切换后是否为收藏状态 */
export function togglePrenatalEduFavorite(
  babyId: string,
  snapshot: Omit<PrenatalEduFavoriteSnapshot, 'savedAt'>,
): boolean {
  const all = readAll()
  const list = all[babyId] ?? []
  const index = list.findIndex((item) => item.code === snapshot.code)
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

export function removePrenatalEduFavorite(babyId: string, code: string): void {
  const all = readAll()
  all[babyId] = (all[babyId] ?? []).filter((item) => item.code !== code)
  writeAll(all)
}
