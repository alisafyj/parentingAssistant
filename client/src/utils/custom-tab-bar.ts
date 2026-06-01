/**
 * 自定义 TabBar 选中态同步。
 *
 * Taro React 页不会自动触发原生 custom-tab-bar 的 pageLifetimes.show，
 * 因此每个 Tab 页在 useDidShow 中显式同步 selected 索引。
 */
import Taro, { useDidShow } from '@tarojs/taro'

export const CUSTOM_TAB_BAR_INDEX = {
  home: 0,
  growth: 1,
  ai: 2,
  earlyEdu: 3,
  mine: 4,
} as const

/** 自定义 TabBar 占位高度，需与 custom-tab-bar/index.wxss 保持一致 */
/** 与 custom-tab-bar：bottom 8rpx + height 96rpx + 内边距，略加缓冲避免遮挡 */
export const CUSTOM_TAB_BAR_OFFSET =
  'calc(120rpx + env(safe-area-inset-bottom))'

interface TabBarLike {
  setData: (data: Record<string, unknown>) => void
}

type PageWithTabBar = {
  getTabBar?: () => TabBarLike
}

export function syncCustomTabBarSelected(selectedIndex: number): void {
  const sync = () => {
    const pages = Taro.getCurrentPages()
    const page = pages[pages.length - 1] as PageWithTabBar | undefined
    const tabBar = page?.getTabBar?.()
    if (tabBar) {
      tabBar.setData({ selected: selectedIndex })
    }
  }

  sync()
  // 部分机型上 TabBar 实例在 useDidShow 首帧尚未就绪，延迟再同步一次
  setTimeout(sync, 0)
}

export function useCustomTabBarSelected(selectedIndex: number): void {
  useDidShow(() => {
    syncCustomTabBarSelected(selectedIndex)
  })
}
