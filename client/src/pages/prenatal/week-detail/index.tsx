/**
 * 孕周详情页：分段阅读孕期科普，支持跳转待产包 / AI / 转出生。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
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

interface WeekFocusCard {
  key: string
  label: string
  title: string
  body: string
  icon: string
}

function resolveTrimesterLabel(week: number): string {
  if (week <= 12) {
    return '孕早期 · 先稳住节奏'
  }
  if (week <= 27) {
    return '孕中期 · 感受变化'
  }
  return '孕晚期 · 为见面准备'
}

function resolveWeekProgress(week: number): number {
  return Math.min(100, Math.max(3, Math.round((week / 40) * 100)))
}

function resolveSectionIcon(key: string): string {
  if (key.includes('baby')) {
    return '🌱'
  }
  if (key.includes('mother')) {
    return '🌷'
  }
  if (key.includes('prepare')) {
    return '🧺'
  }
  return '📖'
}

function resolveActionIcon(type: PrenatalWeekRelatedAction['type']): string {
  if (type === 'prenatal_edu') {
    return '🎵'
  }
  if (type === 'hospital_bag') {
    return '🎒'
  }
  if (type === 'birth_transition') {
    return '👶'
  }
  return '💬'
}

/** 默认 sections 与上方三张重点卡同源，需过滤避免重复展示 */
function resolveExtraReadingSections(
  detail: PrenatalWeekDetailView,
): PrenatalWeekDetailView['sections'] {
  const focusBodies = new Map<string, string>([
    ['baby', detail.babyChange],
    ['mother', detail.motherChange],
    ['prepare', detail.prepareTask],
  ])

  return detail.sections.filter((section) => {
    const focusBody = focusBodies.get(section.key)
    if (focusBody === undefined) {
      return true
    }
    return section.body.trim() !== focusBody.trim()
  })
}

function buildFocusCards(detail: PrenatalWeekDetailView): WeekFocusCard[] {
  return [
    {
      key: 'baby',
      label: '宝宝',
      title: '这周的小变化',
      body: detail.babyChange,
      icon: '🌱',
    },
    {
      key: 'mother',
      label: '妈妈',
      title: '身体与感受',
      body: detail.motherChange,
      icon: '🌷',
    },
    {
      key: 'prepare',
      label: '准备',
      title: '可以做一件小事',
      body: detail.prepareTask,
      icon: '🧺',
    },
  ]
}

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
        setEarlyEduTabIntent({ tab: 'weekly', pregnancyWeek: week })
        void Taro.switchTab({ url: '/pages/early-edu/index' })
      }
    },
    [babyId, detail?.babyId],
  )

  const focusCards = detail ? buildFocusCards(detail) : []
  const extraReadingSections = useMemo(
    () => (detail ? resolveExtraReadingSections(detail) : []),
    [detail],
  )
  const progress = week ? resolveWeekProgress(week) : 0
  const trimesterLabel = week ? resolveTrimesterLabel(week) : '孕期手册'

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.navBar}>
        <View className={styles.backCircle} onClick={() => Taro.navigateBack()}>
          <Text>‹</Text>
        </View>
        <Text className={styles.navTitle}>孕周手册</Text>
      </View>

      {loading ? (
        <View className={styles.loading}>
          <Text>加载中...</Text>
        </View>
      ) : null}

      {!loading && detail ? (
        <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.hero}>
            <View className={styles.heroGlow} />
            <Text className={styles.heroKicker}>{trimesterLabel}</Text>
            <Text className={styles.heroTitle}>
              孕 {detail.pregnancyWeek} 周
            </Text>
            <Text className={styles.heroSubtitle}>
              {detail.visualHint || '把宝宝变化、妈妈感受和本周准备放在一起看，按自己的节奏慢慢来。'}
            </Text>
            <View className={styles.progressPanel}>
              <View className={styles.progressHeader}>
                <Text className={styles.progressLabel}>孕期进度</Text>
                <Text className={styles.progressValue}>{detail.pregnancyWeek}/40 周</Text>
              </View>
              <View className={styles.progressTrack}>
                <View className={styles.progressFill} style={{ width: `${progress}%` }} />
              </View>
            </View>
          </View>

          <View className={styles.focusGrid}>
            {focusCards.map((card) => (
              <View key={card.key} className={styles.focusCard}>
                <View className={styles.focusHeader}>
                  <Text className={styles.focusIcon}>{card.icon}</Text>
                  <Text className={styles.focusLabel}>{card.label}</Text>
                </View>
                <Text className={styles.focusTitle}>{card.title}</Text>
                <Text className={styles.focusBody}>{card.body}</Text>
              </View>
            ))}
          </View>

          {extraReadingSections.length > 0 ? (
            <View className={styles.readingBlock}>
              <View className={styles.blockHeader}>
                <Text className={styles.blockKicker}>延伸阅读</Text>
                <Text className={styles.blockTitle}>本周还有这些补充说明</Text>
              </View>
              {extraReadingSections.map((section, index) => (
                <View key={section.key} className={styles.section}>
                  <View className={styles.sectionMarker}>
                    <Text className={styles.sectionIcon}>
                      {resolveSectionIcon(section.key)}
                    </Text>
                    <Text className={styles.sectionNo}>{`0${index + 1}`.slice(-2)}</Text>
                  </View>
                  <View className={styles.sectionContent}>
                    <Text className={styles.sectionTitle}>{section.title}</Text>
                    <Text className={styles.sectionBody}>{section.body}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View className={styles.safety}>
            <Text className={styles.safetyBadge}>安全提示</Text>
            <Text className={styles.safetyTitle}>出现异常时优先联系医生</Text>
            <Text className={styles.safetyBody}>{detail.safetyTip}</Text>
          </View>

          <View className={styles.actionsHeader}>
            <Text className={styles.blockKicker}>接下来可以做</Text>
            <Text className={styles.blockTitle}>从这一周继续往下走</Text>
          </View>
          <View className={styles.actions}>
            {detail.relatedActions.map((action) => (
              <View
                key={`${action.type}-${action.label}`}
                className={styles.actionBtn}
                onClick={() => handleAction(action)}
              >
                <Text className={styles.actionIcon}>{resolveActionIcon(action.type)}</Text>
                <Text className={styles.actionText}>{action.label}</Text>
                <Text className={styles.actionArrow}>›</Text>
              </View>
            ))}
          </View>

          <View className={styles.sourceCard}>
            <Text className={styles.source}>来源：{detail.sourceName}</Text>
            <Text className={styles.disclaimer}>
              本工具仅提供健康科普信息，不构成医疗建议或诊断。
            </Text>
          </View>
        </ScrollView>
      ) : null}
    </View>
  )
}
