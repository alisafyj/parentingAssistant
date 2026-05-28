/**
 * 喂养弹窗 - 辅食食物库加载与搜索
 */
import { useCallback, useEffect, useState } from 'react'
import { listSolidFoodItems, type FoodItemView } from '../../../api/nutrition'
import { GUEST_FOOD_ITEMS } from '../solid-food/sample-solid-food'

export interface UseFeedingFoodLibraryOptions {
  babyId?: string
  isGuest: boolean
  /** 仅在辅食记录场景下拉取，避免无效请求 */
  enabled: boolean
}

export function useFeedingFoodLibrary({
  babyId,
  isGuest,
  enabled,
}: UseFeedingFoodLibraryOptions) {
  const [foods, setFoods] = useState<FoodItemView[]>([])
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)

  const loadFoods = useCallback(async () => {
    if (!enabled) {
      return
    }
    if (isGuest) {
      const normalized = keyword.trim().toLowerCase()
      setFoods(
        normalized
          ? GUEST_FOOD_ITEMS.filter((item) => item.name.toLowerCase().includes(normalized))
          : GUEST_FOOD_ITEMS,
      )
      return
    }
    setLoading(true)
    try {
      const result = await listSolidFoodItems({
        babyId,
        keyword: keyword.trim() || undefined,
        pageSize: 40,
      })
      setFoods(result.list)
    } finally {
      setLoading(false)
    }
  }, [babyId, enabled, isGuest, keyword])

  useEffect(() => {
    if (!enabled) {
      return
    }
    void loadFoods()
  }, [enabled, loadFoods])

  const recentFoods = foods
    .filter((item) => (Number(item.triedCount) || 0) > 0)
    .sort((a, b) => (Number(b.triedCount) || 0) - (Number(a.triedCount) || 0))
    .slice(0, 6)

  return {
    foods,
    recentFoods,
    keyword,
    setKeyword,
    loading,
    reload: loadFoods,
  }
}
