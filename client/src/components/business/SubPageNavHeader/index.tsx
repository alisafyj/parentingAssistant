/**
 * 二级页顶栏：返回 + 标题（适配全站 custom 导航与状态栏安全区）
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useMemo } from 'react'
import styles from './index.module.scss'

export interface SubPageNavHeaderProps {
  title: string
  /** 未传时默认 navigateBack，栈仅一页则回到首页 Tab */
  onBack?: () => void
}

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}

export function SubPageNavHeader({ title, onBack }: SubPageNavHeaderProps) {
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack()
      return
    }
    const pages = Taro.getCurrentPages()
    if (pages.length > 1) {
      void Taro.navigateBack()
      return
    }
    void Taro.switchTab({ url: '/pages/index/index' })
  }, [onBack])

  return (
    <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
      <Text className={styles.back} onClick={handleBack}>
        ‹
      </Text>
      <Text className={styles.title}>{title}</Text>
    </View>
  )
}
