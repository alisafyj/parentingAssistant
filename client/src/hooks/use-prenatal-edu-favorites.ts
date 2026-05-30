/**
 * 胎教活动收藏 Hook：按宝宝维度读写本地 Storage。
 */
import { useCallback, useEffect, useState } from 'react'
import {
  listPrenatalEduFavorites,
  togglePrenatalEduFavorite,
  type PrenatalEduFavoriteSnapshot,
} from '../utils/prenatal-edu-favorites'

export interface UsePrenatalEduFavoritesResult {
  favorites: PrenatalEduFavoriteSnapshot[]
  refreshFavorites: () => void
  isFavorite: (code: string) => boolean
  toggleFavorite: (
    snapshot: Omit<PrenatalEduFavoriteSnapshot, 'savedAt'>,
  ) => boolean
}

export function usePrenatalEduFavorites(
  babyId: string | undefined,
): UsePrenatalEduFavoritesResult {
  const [favorites, setFavorites] = useState<PrenatalEduFavoriteSnapshot[]>(() =>
    listPrenatalEduFavorites(babyId),
  )

  useEffect(() => {
    setFavorites(listPrenatalEduFavorites(babyId))
  }, [babyId])

  const refreshFavorites = useCallback(() => {
    setFavorites(listPrenatalEduFavorites(babyId))
  }, [babyId])

  const isFavorite = useCallback(
    (code: string) => favorites.some((item) => item.code === code),
    [favorites],
  )

  const toggleFavorite = useCallback(
    (snapshot: Omit<PrenatalEduFavoriteSnapshot, 'savedAt'>) => {
      if (!babyId) {
        return false
      }
      const next = togglePrenatalEduFavorite(babyId, snapshot)
      refreshFavorites()
      return next
    },
    [babyId, refreshFavorites],
  )

  return {
    favorites,
    refreshFavorites,
    isFavorite,
    toggleFavorite,
  }
}
