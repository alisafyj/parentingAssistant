/**
 * AI 助手页（占位）：自定义顶栏，不展示微信默认导航。
 */
import { Text, View } from '@tarojs/components'
import { PageSafeTop } from '../../components/business/page-safe-top'
import styles from './index.module.scss'

export default function AiAssistantPage() {
  return (
    <PageSafeTop>
      <View className={styles.page}>
        <Text className={styles.title}>AI 助手</Text>
      </View>
    </PageSafeTop>
  )
}
