/**
 * 胎教活动详情（只读）：按 code 拉取，无打卡、无加入计划。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import {
  getPrenatalEduActivity,
  type PrenatalEduActivityDetailView,
} from '../../../api/prenatal'
import { ContentCoverImage } from '../../../components/business/ContentCoverImage'
import {
  PRENATAL_EDU_TYPE_LABEL,
  resolvePrenatalEduTypeEmoji,
} from '../../early-edu/constants'
import { useAppContext } from '../../../context/AppContext'
import { usePrenatalEduFavorites } from '../../../hooks/use-prenatal-edu-favorites'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { setAiPendingPrompt } from '../../../utils/tab-navigation-intent'
import styles from './index.module.scss'

export default function PrenatalEduDetailPage() {
  const router = useRouter()
  const { fontScale, currentBaby } = useAppContext()
  const code = router.params.code?.trim() ?? ''
  const babyId = currentBaby?.id
  const { isFavorite, toggleFavorite, refreshFavorites } =
    usePrenatalEduFavorites(babyId)

  useDidShow(() => {
    refreshFavorites()
  })

  const [loading, setLoading] = useState(true)
  const [activity, setActivity] = useState<PrenatalEduActivityDetailView | null>(
    null,
  )
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!code) {
      setLoadError('缺少活动编号')
      setLoading(false)
      return
    }

    let cancelled = false
    void (async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const data = await getPrenatalEduActivity(code)
        if (!cancelled) {
          setActivity(data)
        }
      } catch {
        if (!cancelled) {
          setLoadError('内容加载失败，请返回重试')
          setActivity(null)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [code])

  const handleToggleFavorite = useCallback(() => {
    if (!activity || !babyId) {
      void Taro.showToast({ title: '请先选择宝宝', icon: 'none' })
      return
    }
    const added = toggleFavorite({
      code: activity.code,
      title: activity.title,
      type: activity.type,
      durationMin: activity.durationMin,
      coverImage: activity.coverImage,
    })
    void Taro.showToast({
      title: added ? '已加入收藏' : '已取消收藏',
      icon: 'none',
    })
  }, [activity, babyId, toggleFavorite])

  const handleAskAi = useCallback(() => {
    const prompt =
      activity?.aiPrompt?.trim() ||
      '孕期胎教有哪些安全注意事项？'
    setAiPendingPrompt(prompt)
    void Taro.switchTab({ url: '/pages/ai-assistant/index' })
  }, [activity?.aiPrompt])

  if (loading) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <Text className={styles.meta}>加载中…</Text>
      </View>
    )
  }

  if (loadError || !activity) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.header}>
          <View className={styles.backRow} onClick={() => Taro.navigateBack()}>
            <Text className={styles.backText}>‹ 返回</Text>
          </View>
          <Text className={styles.title}>胎教活动</Text>
          <Text className={styles.meta}>{loadError ?? '暂无内容'}</Text>
        </View>
      </View>
    )
  }

  const typeLabel =
    PRENATAL_EDU_TYPE_LABEL[
      activity.type as keyof typeof PRENATAL_EDU_TYPE_LABEL
    ]

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header}>
        <View className={styles.headerTop}>
          <View className={styles.backRow} onClick={() => Taro.navigateBack()}>
            <Text className={styles.backText}>‹ 返回</Text>
          </View>
          <View className={styles.favoriteBtn} onClick={handleToggleFavorite}>
            <Text className={styles.favoriteIcon}>
              {isFavorite(activity.code) ? '★ 已收藏' : '☆ 收藏'}
            </Text>
          </View>
        </View>
        <View className={styles.heroCover}>
          <ContentCoverImage
            src={activity.coverImage}
            fallbackText={resolvePrenatalEduTypeEmoji(activity.type)}
            imageClassName={styles.heroCoverImage}
            wrapClassName={styles.heroCoverFallback}
            mode='aspectFill'
          />
        </View>
        <Text className={styles.title}>{activity.title}</Text>
        <Text className={styles.meta}>
          孕 {activity.pregnancyWeek} 周
          {typeLabel ? ` · ${typeLabel}` : ''}
          {activity.durationMin > 0
            ? ` · 约 ${activity.durationMin} 分钟`
            : ''}{' '}
          · 仅阅读参考
        </Text>
      </View>

      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.themeBox}>
          <Text className={styles.themeLabel}>本周主题</Text>
          <Text className={styles.themeText}>{activity.theme}</Text>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>步骤</Text>
          {activity.steps.map((step, index) => (
            <View key={`${index}-${step}`} className={styles.stepRow}>
              <Text className={styles.stepIndex}>{index + 1}</Text>
              <Text className={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        {activity.safetyNote ? (
          <View className={styles.safetyBox}>
            <Text className={styles.safetyTitle}>安全提示</Text>
            <Text className={styles.safetyText}>{activity.safetyNote}</Text>
          </View>
        ) : null}

        {activity.sourceName ? (
          <Text className={styles.source}>参考来源：{activity.sourceName}</Text>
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
