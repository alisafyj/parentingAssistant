/**
 * 首页展示层纯函数：图标映射、周导航圆点样式键
 */
import type { TodayActionType, WeekDotState } from '../../../api/home'
import { HOME_ASSETS } from '../constants'

/** 今日行动项左侧图标路径 */
export function resolveTodayActionIcon(type: TodayActionType | string): string {
  if (type === 'vaccine') {
    return HOME_ASSETS.vaccine
  }
  if (type === 'checkup') {
    return HOME_ASSETS.vaccine
  }
  if (type === 'game') {
    return HOME_ASSETS.voice
  }
  if (type === 'sleep') {
    return HOME_ASSETS.sleep
  }
  return HOME_ASSETS.voice
}

/** 周导航七日圆点对应的 CSS Modules 键名 */
export function resolveWeekDotStyleKey(
  dot: WeekDotState,
): 'weekDotToday' | 'weekDotPast' | 'weekDotFuture' {
  if (dot === 'today') {
    return 'weekDotToday'
  }
  if (dot === 'past') {
    return 'weekDotPast'
  }
  return 'weekDotFuture'
}
