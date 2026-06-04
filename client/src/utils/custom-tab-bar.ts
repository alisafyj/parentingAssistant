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
export const CUSTOM_TAB_BAR_OFFSET =
  'calc(120rpx + env(safe-area-inset-bottom))'

interface TabBarLike {
  setData: (data: Record<string, unknown>) => void
}

type PageWithTabBar = {
  getTabBar?: () => TabBarLike
}

interface TabBarWithMethods extends TabBarLike {
  refreshTabBarList?: () => void
  updateSelected?: (index: number) => void
}

/** 快速连点时丢弃过期 useDidShow，只保留最后一次 show */
let tabPageShowSeq = 0

function getTabBarFromTopPage(): TabBarWithMethods | undefined {
  const pages = Taro.getCurrentPages()
  const page = pages[pages.length - 1] as PageWithTabBar | undefined
  return page?.getTabBar?.() as TabBarWithMethods | undefined
}

/** 按当前宝宝档案刷新底部「早教 / 陪伴」文案（不改动选中态） */
export function syncCustomTabBarLabels(): void {
  getTabBarFromTopPage()?.refreshTabBarList?.()
}

/**
 * 将 TabBar 高亮设为指定索引（立即执行，不依赖路由反查）。
 * @param showSeq 与 useDidShow 绑定，用于忽略过期的同步
 */
export function syncCustomTabBarSelected(
  selectedIndex: number,
  showSeq?: number,
): void {
  if (showSeq != null && showSeq !== tabPageShowSeq) {
    return
  }
  getTabBarFromTopPage()?.updateSelected?.(selectedIndex)
}

export function useCustomTabBarSelected(selectedIndex: number): void {
  useDidShow(() => {
    const seq = ++tabPageShowSeq
    syncCustomTabBarSelected(selectedIndex, seq)
    // TabBar 实例偶发晚于 useDidShow 就绪，补一次同序号的同步
    setTimeout(() => {
      syncCustomTabBarSelected(selectedIndex, seq)
    }, 0)
  })
}
