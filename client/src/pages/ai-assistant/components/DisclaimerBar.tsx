/**
 * AI 免责声明条。
 */
import { Text, View } from '@tarojs/components'
import { AI_DISCLAIMER } from '../constants'
import styles from '../index.module.scss'

export function DisclaimerBar() {
  return (
    <View className={styles.disclaimerBar}>
      <Text>♡ {AI_DISCLAIMER}</Text>
    </View>
  )
}
