/**
 * 按关键字在早教游戏库中解析游戏 ID（首页 FAQ、Tab 意图等共用）
 */
import { listEducationGames } from '../api/education'
import type { EarlyEduGameSearchIntent } from './tab-navigation-intent'

export async function resolveEducationGameId(
  babyId: string,
  search: EarlyEduGameSearchIntent,
): Promise<string | null> {
  for (const keyword of search.keywords) {
    const result = await listEducationGames({
      babyId,
      keyword,
      page: 1,
      pageSize: 10,
    })
    if (result.list[0]?.id) {
      return result.list[0].id
    }
  }
  if (search.fallbackTitle) {
    const result = await listEducationGames({
      babyId,
      keyword: search.fallbackTitle,
      page: 1,
      pageSize: 20,
    })
    const exact = result.list.find((item) => item.title === search.fallbackTitle)
    return exact?.id ?? result.list[0]?.id ?? null
  }
  return null
}
