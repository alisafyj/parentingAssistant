/**
 * 照护专题详情页（内容来自 care 专题库，按 code 拉取）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { useAppContext } from '../../../context/AppContext'
import { getCareTopicDetail, type CareTopicDetail } from '../../../api/care'
import { navigateToAiWithCareTopic, navigateToEducationGame } from '../../index/utils/care-navigation'
import { getHealthScheduleNavMetrics } from '../../health/vaccine-schedule/utils/nav-layout'
import styles from './index.module.scss'

const HEALTH_DISCLAIMER =
  '本工具仅提供健康科普信息，不构成医疗建议或诊断。'

export default function CareTopicDetailPage() {
  const { fontScale } = useAppContext()
  const navMetrics = useMemo(() => getHealthScheduleNavMetrics(), [])
  const router = useRouter()
  const code = router.params.code ?? ''
  const babyId = router.params.babyId
  const anchor = router.params.anchor
    ? decodeURIComponent(router.params.anchor)
    : undefined

  const [detail, setDetail] = useState<CareTopicDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!code) {
      setError('专题不存在')
      setLoading(false)
      return
    }
    void (async () => {
      try {
        const data = await getCareTopicDetail(code, { babyId })
        setDetail(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败')
      } finally {
        setLoading(false)
      }
    })()
  }, [babyId, code])

  const anchorSectionId = useMemo(() => {
    if (!anchor || !detail) {
      return null
    }
    const match = detail.sections.find((s) => s.heading.includes(anchor))
    return match ? `section-${match.heading}` : null
  }, [anchor, detail])

  const handleAskAi = useCallback(() => {
    if (!detail) {
      return
    }
    const prompt =
      detail.relatedAiPrompt ??
      `请结合当前阶段，说明「${detail.title}」的注意事项。`
    navigateToAiWithCareTopic(prompt, detail.code)
  }, [detail])

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  if (loading) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View
          className={styles.header}
          style={{ paddingTop: `${navMetrics.headerPaddingTopPx}px` }}
        >
          <Text className={styles.back} onClick={handleBack}>
            ‹
          </Text>
          <Text className={styles.headerTitle}>照护指南</Text>
        </View>
        <Text className={styles.hint}>加载中...</Text>
      </View>
    )
  }

  if (error || !detail) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View
          className={styles.header}
          style={{ paddingTop: `${navMetrics.headerPaddingTopPx}px` }}
        >
          <Text className={styles.back} onClick={handleBack}>
            ‹
          </Text>
          <Text className={styles.headerTitle}>照护指南</Text>
        </View>
        <Text className={styles.hint}>{error ?? '专题不存在'}</Text>
      </View>
    )
  }

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View
        className={styles.header}
        style={{ paddingTop: `${navMetrics.headerPaddingTopPx}px` }}
      >
        <Text className={styles.back} onClick={handleBack}>
          ‹
        </Text>
        <Text className={styles.headerTitle}>{detail.title}</Text>
      </View>
      <ScrollView className={styles.scroll} scrollY>
        <View className={styles.body}>
          <View className={styles.hero}>
            <Text className={styles.kicker}>照护专题 · {detail.categoryLabel}</Text>
            <Text className={styles.heroTitle}>{detail.title}</Text>
            <Text className={styles.heroSummary}>{detail.summary}</Text>
            {detail.weekLabel ? (
              <Text className={styles.heroMeta}>{detail.weekLabel}</Text>
            ) : null}
          </View>

          {detail.sections.map((section) => (
            <View
              key={section.heading}
              id={`section-${section.heading}`}
              className={
                anchorSectionId === `section-${section.heading}`
                  ? styles.sectionHighlight
                  : styles.section
              }
            >
              <Text className={styles.sectionTitle}>{section.heading}</Text>
              <Text className={styles.sectionBody}>{section.body}</Text>
            </View>
          ))}

          {detail.safetyNotes.length > 0 ? (
            <View className={styles.safety}>
              <Text className={styles.safetyTitle}>安全提示</Text>
              {detail.safetyNotes.map((note) => (
                <Text key={note} className={styles.safetyItem}>
                  · {note}
                </Text>
              ))}
            </View>
          ) : null}

          {detail.relatedGames.length > 0 ? (
            <View className={styles.related}>
              <Text className={styles.relatedTitle}>相关亲子练习</Text>
              {detail.relatedGames.map((game) => (
                <View
                  key={game.id}
                  className={styles.gameRow}
                  onClick={() => navigateToEducationGame(game.id)}
                >
                  <Text className={styles.gameTitle}>{game.title}</Text>
                  <Text className={styles.gameLink}>去练习 ›</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View className={styles.aiBtn} onClick={handleAskAi}>
            <Text className={styles.aiBtnTitle}>还有疑问？问问 AI</Text>
            <Text className={styles.aiBtnSub}>将带上本专题上下文，回答更贴近当前阶段</Text>
          </View>
        </View>
      </ScrollView>

      <View className={styles.footer}>
        <Text className={styles.disclaimer}>{detail.disclaimer || HEALTH_DISCLAIMER}</Text>
      </View>
    </View>
  )
}
