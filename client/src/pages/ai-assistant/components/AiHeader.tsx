/**
 * AI 助手顶部栏。
 */
import { Text, View } from '@tarojs/components'
import styles from '../index.module.scss'

export interface AiHeaderProps {
  onNewSession: () => void
  onOpenToolbox: () => void
  onOpenHistory: () => void
}

export function AiHeader({
  onNewSession,
  onOpenToolbox,
  onOpenHistory,
}: AiHeaderProps) {
  return (
    <View className={styles.header}>
      <View className={styles.newButton} onClick={onNewSession}>
        <Text className={styles.newPlus}>+</Text>
        <Text>新对话</Text>
      </View>
      <Text className={styles.headerTitle}>AI 助手</Text>
      <View className={styles.headerActions}>
        <View className={styles.headerAction} onClick={onOpenToolbox}>
          <Text className={styles.headerActionIcon}>▣</Text>
          <Text>工具箱</Text>
        </View>
        <View className={styles.headerAction} onClick={onOpenHistory}>
          <Text className={styles.headerActionIcon}>◷</Text>
          <Text>历史记录</Text>
        </View>
      </View>
    </View>
  )
}
