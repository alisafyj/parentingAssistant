/**
 * 胎教活动详情（只读）：无打卡、无加入计划。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useMemo } from 'react'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { setAiPendingPrompt } from '../../../utils/tab-navigation-intent'
import styles from './index.module.scss'

export default function PrenatalEduDetailPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()

  const title = decodeURIComponent(router.params.title ?? '胎教活动')
  const durationMin = Number(router.params.durationMin ?? 0)
  const safetyNote = decodeURIComponent(router.params.safetyNote ?? '')
  const sourceName = decodeURIComponent(router.params.sourceName ?? '')
  const steps = useMemo(() => {
    try {
      const raw = router.params.steps ?? '[]'
      const parsed = JSON.parse(decodeURIComponent(raw)) as string[]
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }, [router.params.steps])

  const handleAskAi = () => {
    setAiPendingPrompt('孕期胎教有哪些安全注意事项？')
    void Taro.switchTab({ url: '/pages/ai-assistant/index' })
  }

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header}>
        <View className={styles.backRow} onClick={() => Taro.navigateBack()}>
          <Text className={styles.backText}>‹ 返回</Text>
        </View>
        <Text className={styles.title}>{title}</Text>
        {durationMin > 0 ? (
          <Text className={styles.meta}>建议时长约 {durationMin} 分钟 · 仅阅读参考</Text>
        ) : (
          <Text className={styles.meta}>仅阅读参考，无需打卡</Text>
        )}
      </View>

      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.section}>
          <Text className={styles.sectionTitle}>步骤</Text>
          {steps.map((step, index) => (
            <View key={`${index}-${step}`} className={styles.stepRow}>
              <Text className={styles.stepIndex}>{index + 1}</Text>
              <Text className={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        {safetyNote ? (
          <View className={styles.safetyBox}>
            <Text className={styles.safetyTitle}>安全提示</Text>
            <Text className={styles.safetyText}>{safetyNote}</Text>
          </View>
        ) : null}

        {sourceName ? (
          <Text className={styles.source}>参考来源：{sourceName}</Text>
        ) : null}
      </ScrollView>

      <View className={styles.footer}>
        <View className={styles.secondaryBtn} onClick={() => Taro.navigateBack()}>
          <Text>返回</Text>
        </View>
        <View className={styles.primaryBtn} onClick={handleAskAi}>
          <Text>去问 AI</Text>
        </View>
      </View>
    </View>
  )
}
