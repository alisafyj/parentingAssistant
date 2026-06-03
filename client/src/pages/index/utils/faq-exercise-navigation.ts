/**
 * 首页 FAQ「试试 XX」与早教游戏库/详情的映射
 */
import Taro from '@tarojs/taro'
import { resolveEducationGameId } from '../../../utils/education-game-resolve'
import { setEarlyEduTabIntent } from '../../../utils/tab-navigation-intent'
import type { EarlyEduGameSearchIntent } from '../../../utils/tab-navigation-intent'

const FAQ_EXERCISE_ROUTES: Record<string, EarlyEduGameSearchIntent> = {
  试试排气操: { keywords: ['排气', '蹬腿'], fallbackTitle: '蹬腿游戏' },
}

/** 排气操等 FAQ 运动建议：优先打开匹配游戏详情，否则进入游戏库并带搜索意图 */
export async function navigateFaqExercise(
  actionText: string,
  babyId?: string,
): Promise<void> {
  const route = FAQ_EXERCISE_ROUTES[actionText]
  if (!route) {
    setEarlyEduTabIntent({ tab: 'weekly' })
    void Taro.switchTab({ url: '/pages/early-edu/index' })
    return
  }

  if (babyId) {
    try {
      const gameId = await resolveEducationGameId(babyId, route)
      if (gameId) {
        setEarlyEduTabIntent({ tab: 'library', openGameId: gameId })
        void Taro.switchTab({ url: '/pages/early-edu/index' })
        return
      }
    } catch {
      // 网络失败时仍进入游戏库，由用户自行浏览
    }
  }

  setEarlyEduTabIntent({ tab: 'library', openGameSearch: route })
  void Taro.switchTab({ url: '/pages/early-edu/index' })
}
