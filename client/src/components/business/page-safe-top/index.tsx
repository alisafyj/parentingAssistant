/**
 * 业务组件：自定义导航页顶部安全区占位（隐藏系统导航栏后避免内容顶到状态栏）。
 */
import { View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo, type ReactNode } from 'react'
import styles from './index.module.scss'

function getStatusBarHeight(): number {
  try {
    return Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    return 0
  }
}

export interface PageSafeTopProps {
  children: ReactNode
  /** 状态栏下方的额外内边距（px） */
  extraPadding?: number
}

export function PageSafeTop({ children, extraPadding = 12 }: PageSafeTopProps) {
  const statusBarHeight = useMemo(getStatusBarHeight, [])

  return (
    <View
      className={styles.wrap}
      style={{ paddingTop: `${statusBarHeight + extraPadding}px` }}
    >
      {children}
    </View>
  )
}
