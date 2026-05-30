/**
 * 孕周详情页：分段阅读孕期科普，支持跳转待产包 / AI / 转出生。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import {
  getPrenatalWeekDetail,
  type PrenatalWeekDetailView,
  type PrenatalWeekRelatedAction,
} from '../../../api/prenatal'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import {
  setAiPendingPrompt,
  setEarlyEduTabIntent,
} from '../../../utils/tab-navigation-intent'
import styles from './index.module.scss'

export default function PrenatalWeekDetailPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()
  const babyId = router.params.babyId
  const week = Number(router.params.week ?? 0)
  const [detail, setDetail] = useState<PrenatalWeekDetailView | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!week || week < 1 || week > 40) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const data = await getPrenatalWeekDetail(week, babyId)
      setDetail(data)
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '加载失败',
        icon: 'none',
      })
    } finally {
      setLoading(false)
    }
  }, [babyId, week])

  useEffect(() => {
    void load()
  }, [load])

  const handleAction = useCallback(
    (action: PrenatalWeekRelatedAction) => {
      const id = detail?.babyId ?? babyId
      if (action.type === 'hospital_bag' && id) {
        void Taro.navigateTo({
          url: `/pages/prenatal/hospital-bag/index?babyId=${id}`,
        })
        return
      }
      if (action.type === 'ai' && action.prompt) {
        setAiPendingPrompt(action.prompt)
        void Taro.switchTab({ url: '/pages/ai-assistant/index' })
        return
      }
      if (action.type === 'birth_transition' && id) {
        void Taro.navigateTo({
          url: `/pages/prenatal/birth-transition/index?babyId=${id}`,
        })
        return
      }
      if (action.type === 'prenatal_edu') {
        setEarlyEduTabIntent({ tab: 'weekly' })
        void Taro.switchTab({ url: '/pages/early-edu/index' })
      }
    },
    [babyId, detail?.babyId],
  )

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header}>
        <View className={styles.backRow} onClick={() => Taro.navigateBack()}>
          <Text className={styles.backText}>‹ 返回</Text>
        </View>
        <Text className={styles.title}>
          {detail?.title ?? (week ? `第 ${week} 周` : '孕周详情')}
        </Text>
        {detail?.visualHint ? (
          <Text className={styles.hint}>{detail.visualHint}</Text>
        ) : null}
      </View>

      {loading ? (
        <View className={styles.loading}>
          <Text>加载中...</Text>
        </View>
      ) : null}

      {!loading && detail ? (
        <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
          {detail.sections.map((section) => (
            <View key={section.key} className={styles.section}>
              <Text className={styles.sectionTitle}>{section.title}</Text>
              <Text className={styles.sectionBody}>{section.body}</Text>
            </View>
          ))}

          <View className={styles.safety}>
            <Text className={styles.safetyTitle}>安全提示</Text>
            <Text className={styles.safetyBody}>{detail.safetyTip}</Text>
          </View>

          <View className={styles.actions}>
            {detail.relatedActions.map((action) => (
              <View
                key={`${action.type}-${action.label}`}
                className={styles.actionBtn}
                onClick={() => handleAction(action)}
              >
                <Text>{action.label}</Text>
              </View>
            ))}
          </View>

          <Text className={styles.source}>来源：{detail.sourceName}</Text>
          <Text className={styles.disclaimer}>
            本工具仅提供健康科普信息，不构成医疗建议或诊断。
          </Text>
        </ScrollView>
      ) : null}
    </View>
  )
}
