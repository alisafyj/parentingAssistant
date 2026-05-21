/**
 * AI 助手页（占位）：顶栏固定，内容区独立滚动。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import styles from './index.module.scss'

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 18}px`
  } catch {
    return '92rpx'
  }
}

export default function AiAssistantPage() {
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])

  return (
    <View className={styles.page}>
      <View className={styles.headerWrap} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.title}>AI 助手</Text>
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.tabContent}>
          <Text className={styles.placeholder}>功能开发中，敬请期待</Text>
        </View>
      </ScrollView>
    </View>
  )
}
