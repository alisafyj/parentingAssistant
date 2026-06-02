/**
 * 健康日程相关页导航栏布局：避开微信小程序右上角胶囊区域
 */
import Taro from '@tarojs/taro'

const CAPSULE_GAP_PX = 12

export interface HealthScheduleNavMetrics {
  /** 状态栏 + 导航内容区顶部内边距（px） */
  headerPaddingTopPx: number
  /** 导航栏右侧留白，避免标题/按钮被胶囊遮挡（px） */
  headerPaddingRightPx: number
}

export function getHealthScheduleNavMetrics(): HealthScheduleNavMetrics {
  let statusBarHeight = 0
  try {
    statusBarHeight = Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    statusBarHeight = 0
  }

  const headerPaddingTopPx = statusBarHeight + 12

  if (process.env.TARO_ENV !== 'weapp') {
    return {
      headerPaddingTopPx,
      headerPaddingRightPx: 24,
    }
  }

  try {
    const sys = Taro.getSystemInfoSync()
    const menu = Taro.getMenuButtonBoundingClientRect()
    const windowWidth = sys.windowWidth ?? 375
    const capsuleReserve = windowWidth - menu.left + CAPSULE_GAP_PX
    return {
      headerPaddingTopPx,
      headerPaddingRightPx: Math.max(24, capsuleReserve),
    }
  } catch {
    return {
      headerPaddingTopPx,
      headerPaddingRightPx: 96,
    }
  }
}
