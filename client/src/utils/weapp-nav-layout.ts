/**
 * 微信小程序自定义顶栏：状态栏 + 胶囊所在导航内容区高度计算。
 */
import Taro from '@tarojs/taro'

/** 非小程序环境的导航内容区兜底高度（px） */
const FALLBACK_NAV_CONTENT_HEIGHT_PX = 44

/**
 * 页面顶部 padding-top（px）：状态栏高度 + 胶囊行高度。
 * 胶囊行高度 = (胶囊 top - 状态栏) * 2 + 胶囊 height，与微信自定义导航栏一致。
 */
export function getWeappTopSafePaddingPx(): number {
  let statusBarHeight = 0
  try {
    statusBarHeight = Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    statusBarHeight = 0
  }

  if (process.env.TARO_ENV !== 'weapp') {
    return statusBarHeight + FALLBACK_NAV_CONTENT_HEIGHT_PX
  }

  try {
    const menu = Taro.getMenuButtonBoundingClientRect()
    const gapAboveCapsule = Math.max(0, menu.top - statusBarHeight)
    const capsuleRowHeight = gapAboveCapsule * 2 + menu.height
    return statusBarHeight + Math.max(capsuleRowHeight, FALLBACK_NAV_CONTENT_HEIGHT_PX)
  } catch {
    return statusBarHeight + FALLBACK_NAV_CONTENT_HEIGHT_PX
  }
}

/** 供内联 style 使用的 padding-top 字符串 */
export function getWeappTopSafePaddingTop(): string {
  return `${getWeappTopSafePaddingPx()}px`
}
