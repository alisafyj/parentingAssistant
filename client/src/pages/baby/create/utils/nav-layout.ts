/**
 * 创建宝宝页导航栏布局：避开微信小程序右上角胶囊，防止装饰图被遮挡。
 */
import Taro from '@tarojs/taro'

const ELEPHANT_WIDTH_RPX = 118
const CAPSULE_GAP_PX = 10

export interface CreateNavLayoutMetrics {
  statusBarPaddingTop: number
  /** 大象装饰图距导航栏右侧距离（px） */
  elephantRightPx: number
  /** 导航栏右侧内边距，避免标题与装饰图重叠 */
  navPaddingRightPx: number
}

export function getCreateNavLayoutMetrics(): CreateNavLayoutMetrics {
  let statusBarPaddingTop = 0
  try {
    statusBarPaddingTop = Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    statusBarPaddingTop = 0
  }

  if (process.env.TARO_ENV !== 'weapp') {
    return {
      statusBarPaddingTop,
      elephantRightPx: 21,
      navPaddingRightPx: 32,
    }
  }

  try {
    const sys = Taro.getSystemInfoSync()
    const menu = Taro.getMenuButtonBoundingClientRect()
    const windowWidth = sys.windowWidth ?? 375
    const elephantWidthPx = (ELEPHANT_WIDTH_RPX / 750) * windowWidth
    const capsuleLeftFromRight = windowWidth - menu.left
    const elephantRightPx = capsuleLeftFromRight + CAPSULE_GAP_PX
    const navPaddingRightPx = Math.max(
      32,
      elephantRightPx + elephantWidthPx + 8,
    )

    return {
      statusBarPaddingTop,
      elephantRightPx,
      navPaddingRightPx,
    }
  } catch {
    return {
      statusBarPaddingTop,
      elephantRightPx: 96,
      navPaddingRightPx: 120,
    }
  }
}
