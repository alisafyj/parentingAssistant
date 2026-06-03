/**
 * 亲子游戏收藏 Hook：按宝宝读写本地 Storage，变更后触发列表重绘。
 */
import { useCallback, useMemo, useState } from 'react'
import type { GameListItemView } from '../api/education'
import {
  isEducationGameFavorite,
  listEducationGameFavorites,
  toggleEducationGameFavorite,
  type EducationGameFavoriteSnapshot,
} from '../utils/education-game-favorites'

export function useEducationGameFavorites(babyId: string | undefined) {
  const [version, setVersion] = useState(0)

  const favorites = useMemo(
    () => listEducationGameFavorites(babyId),
    [babyId, version],
  )

  const favoriteIds = useMemo(
    () => new Set(favorites.map((item) => item.gameId)),
    [favorites],
  )

  const isFavorite = useCallback(
    (gameId: string) => isEducationGameFavorite(babyId, gameId),
    [babyId, version],
  )

  const toggleFavorite = useCallback(
    (game: Pick<GameListItemView, 'id' | 'title' | 'moduleLabel' | 'coverImage'>) => {
      if (!babyId) {
        return false
      }
      const added = toggleEducationGameFavorite(babyId, {
        gameId: game.id,
        title: game.title,
        moduleLabel: game.moduleLabel,
        coverImage: game.coverImage,
      })
      setVersion((v) => v + 1)
      return added
    },
    [babyId],
  )

  const toggleFavoriteBySnapshot = useCallback(
    (snapshot: Omit<EducationGameFavoriteSnapshot, 'savedAt'>) => {
      if (!babyId) {
        return false
      }
      const added = toggleEducationGameFavorite(babyId, snapshot)
      setVersion((v) => v + 1)
      return added
    },
    [babyId],
  )

  return {
    favorites,
    favoriteIds,
    isFavorite,
    toggleFavorite,
    toggleFavoriteBySnapshot,
  }
}
