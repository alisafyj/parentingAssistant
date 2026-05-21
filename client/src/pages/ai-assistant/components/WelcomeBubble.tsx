/**
 * 冷启动欢迎气泡。
 */
import { Text, View } from '@tarojs/components'
import styles from '../index.module.scss'

export interface WelcomeBubbleProps {
  babyLabel: string
}

export function WelcomeBubble({ babyLabel }: WelcomeBubbleProps) {
  return (
    <View className={styles.welcomeRow}>
      <View className={styles.robotAvatar}>
        <Text>🤖</Text>
      </View>
      <View className={styles.welcomeBubble}>
        <Text>
          {babyLabel}
          这一周你可能会发现宝宝的清醒时间变长了，对周围的声音也更敏感了。有什么我可以帮你的吗？
        </Text>
      </View>
    </View>
  )
}
