/**
 * 成长页 · 照护指南列表（嵌入 Tab 或全列表页）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  listCareTopics,
  type CareAudience,
  type CareTopicListItem,
} from '../../../../api/care'
import {
  navigateToCareTopicDetail,
  navigateToCareTopicsList,
} from '../../../index/utils/care-navigation'
import styles from './index.module.scss'

const LIBRARY_PREVIEW_SIZE = 5

export interface CareGuidePanelProps {
  audience: CareAudience
  babyId?: string
  weekNumber?: number
  pregnancyWeek?: number
  /** embedded：成长 Tab 内预览；full：独立全列表页 */
  variant?: 'embedded' | 'full'
}

export function CareGuidePanel({
  audience,
  babyId,
  weekNumber,
  pregnancyWeek,
  variant = 'embedded',
}: CareGuidePanelProps) {
  const isFullList = variant === 'full'
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Record<string, string>>({})
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [weeklyPicks, setWeeklyPicks] = useState<CareTopicListItem[]>([])
  const [list, setList] = useState<CareTopicListItem[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await listCareTopics({
        audience,
        babyId,
        weekNumber,
        pregnancyWeek,
        page: 1,
        pageSize: 50,
        category: activeCategory ?? undefined,
      })
      setCategories(result.categories)
      const picks = result.list.filter((item) => item.isWeeklyPick)
      setWeeklyPicks(picks.length > 0 ? picks : result.list.slice(0, 3))
      setList(result.list)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [activeCategory, audience, babyId, pregnancyWeek, weekNumber])

  useEffect(() => {
    void load()
  }, [load])

  const categoryKeys = Object.keys(categories)
  const activeCategoryLabel = activeCategory ? categories[activeCategory] : '全部专题'
  const heroTitle = audience === 'maternal' ? '孕妈妈护理手账' : '宝宝照护指南'
  const heroSubtitle =
    audience === 'maternal'
      ? '按孕周整理身体变化、产检提醒、饮食禁忌与情绪支持。'
      : '把胀气、喂养、睡眠、清洁这些高频照护点放在同一个地方。'

  const weeklyCodes = useMemo(
    () => new Set(weeklyPicks.map((item) => item.code)),
    [weeklyPicks],
  )

  const libraryItems = useMemo(
    () => list.filter((item) => !weeklyCodes.has(item.code)),
    [list, weeklyCodes],
  )

  const previewItems = useMemo(
    () => (isFullList ? list : libraryItems.slice(0, LIBRARY_PREVIEW_SIZE)),
    [isFullList, libraryItems, list],
  )

  const hasMoreTopics = !isFullList && libraryItems.length > LIBRARY_PREVIEW_SIZE

  const handleOpen = useCallback(
    (code: string) => {
      navigateToCareTopicDetail(code, { babyId })
    },
    [babyId],
  )

  const handleViewAll = useCallback(() => {
    navigateToCareTopicsList({
      audience,
      babyId,
      weekNumber,
      pregnancyWeek,
    })
  }, [audience, babyId, pregnancyWeek, weekNumber])

  const renderTopicCard = useCallback(
    (item: CareTopicListItem, emphasized: boolean) => (
      <View
        key={item.code}
        className={emphasized ? styles.pickCard : styles.topicCard}
        onClick={() => handleOpen(item.code)}
      >
        {emphasized ? <Text className={styles.pickKicker}>本周推荐</Text> : null}
        <View className={styles.cardMetaRow}>
          <Text className={styles.cardTag}>{item.categoryLabel}</Text>
          {item.weekLabel ? (
            <Text className={styles.cardWeek}>{item.weekLabel}</Text>
          ) : null}
        </View>
        <Text className={styles.cardMainTitle}>{item.title}</Text>
        <Text className={styles.cardSubTitle} numberOfLines={2}>
          {item.summary}
        </Text>
        <View className={styles.cardFoot}>
          <Text className={styles.readMore}>阅读要点</Text>
          <Text className={styles.cardArrow}>›</Text>
        </View>
      </View>
    ),
    [handleOpen],
  )

  if (loading && list.length === 0) {
    return (
      <View className={styles.wrap}>
        <Text className={styles.hint}>正在加载照护指南...</Text>
      </View>
    )
  }

  if (error && list.length === 0) {
    return (
      <View className={styles.wrap}>
        <Text className={styles.hint}>{error}</Text>
        <View className={styles.retry} onClick={() => void load()}>
          <Text>点击重试</Text>
        </View>
      </View>
    )
  }

  return (
    <View className={styles.wrap}>
      {isFullList ? (
        <View className={styles.pageIntro}>
          <Text className={styles.pageIntroTitle}>按主题筛选</Text>
          <Text className={styles.pageIntroDesc}>
            {audience === 'maternal'
              ? '按孕周与主题浏览护理科普，点击卡片阅读要点。'
              : '按周龄与主题浏览照护科普，点击卡片阅读要点。'}
          </Text>
        </View>
      ) : null}

      {!isFullList ? (
        <View className={styles.heroCard}>
          <View className={styles.heroText}>
            <Text className={styles.eyebrow}>
              {audience === 'maternal' ? 'MATERNAL CARE' : 'BABY CARE'}
            </Text>
            <Text className={styles.heroTitle}>{heroTitle}</Text>
            <Text className={styles.heroSubtitle}>{heroSubtitle}</Text>
          </View>
          <View className={styles.heroBadge}>
            <Text className={styles.heroBadgeNum}>{list.length}</Text>
            <Text className={styles.heroBadgeText}>篇专题</Text>
          </View>
        </View>
      ) : null}

      {categoryKeys.length > 0 ? (
        <View className={styles.filterBlock}>
          <View className={styles.filterHeader}>
            <Text className={styles.filterTitle}>
              {isFullList ? '主题分类' : '按主题筛选'}
            </Text>
            <Text className={styles.filterCurrent}>{activeCategoryLabel}</Text>
          </View>
          <ScrollView className={styles.chips} scrollX showScrollbar={false}>
            <View
              className={`${styles.chip} ${activeCategory === null ? styles.chipActive : ''}`}
              onClick={() => setActiveCategory(null)}
            >
              <Text>全部</Text>
            </View>
            {categoryKeys.map((key) => (
              <View
                key={key}
                className={`${styles.chip} ${activeCategory === key ? styles.chipActive : ''}`}
                onClick={() => setActiveCategory(key)}
              >
                <Text>{categories[key]}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {!isFullList && weeklyPicks.length > 0 ? (
        <View className={styles.section}>
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle}>本周重点</Text>
            <Text className={styles.sectionHint}>优先读这几篇</Text>
          </View>
          {weeklyPicks.map((item) => renderTopicCard(item, true))}
        </View>
      ) : null}

      <View className={styles.section}>
        <View className={styles.sectionHeader}>
          <Text className={styles.sectionTitle}>
            {isFullList ? '全部专题' : '专题库'}
          </Text>
          <Text className={styles.sectionHint}>
            {isFullList ? `共 ${list.length} 篇` : activeCategoryLabel}
          </Text>
        </View>
        {previewItems.length === 0 ? (
          <Text className={styles.hint}>当前周龄暂无专题，敬请期待</Text>
        ) : (
          previewItems.map((item) => renderTopicCard(item, isFullList))
        )}
        {hasMoreTopics ? (
          <View className={styles.viewAllRow} onClick={handleViewAll}>
            <Text className={styles.viewAllText}>
              查看全部专题（{libraryItems.length}）
            </Text>
            <Text className={styles.viewAllArrow}>›</Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}
