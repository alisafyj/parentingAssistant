/**
 * 预产期 Tab1：本周胎教主题、分类筛选、收藏与活动列表。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import type { WeeklyPlanView } from '../../../../api/education'
import { useAppContext } from '../../../../context/AppContext'
import { usePrenatalEduFavorites } from '../../../../hooks/use-prenatal-edu-favorites'
import {
  PRENATAL_EDU_TYPE_CHIPS,
  type PrenatalEduTypeFilter,
} from '../../constants'
import styles from '../../index.module.scss'
import { PrenatalEduActivityCard } from './PrenatalEduActivityCard'

export interface PrenatalEduWeeklySectionProps {
  weeklyPlan: WeeklyPlanView
}

export function PrenatalEduWeeklySection({
  weeklyPlan,
}: PrenatalEduWeeklySectionProps) {
  const plan = weeklyPlan.prenatalPlan!
  const { currentBaby } = useAppContext()
  const babyId = currentBaby?.id
  const { favorites, refreshFavorites, toggleFavorite } =
    usePrenatalEduFavorites(babyId)
  const [typeFilter, setTypeFilter] = useState<PrenatalEduTypeFilter>('all')

  useDidShow(() => {
    refreshFavorites()
  })

  const filteredActivities = useMemo(() => {
    if (typeFilter === 'all') {
      return plan.activities
    }
    return plan.activities.filter((item) => item.type === typeFilter)
  }, [plan.activities, typeFilter])

  const visibleTypeChips = useMemo(() => {
    const typeCount = new Map<string, number>()
    plan.activities.forEach((item) => {
      typeCount.set(item.type, (typeCount.get(item.type) ?? 0) + 1)
    })

    return PRENATAL_EDU_TYPE_CHIPS.filter(
      (chip) => chip.key === 'all' || typeCount.has(chip.key),
    ).map((chip) => ({
      ...chip,
      label:
        chip.key === 'all'
          ? `全部 ${plan.activities.length}`
          : `${chip.label} ${typeCount.get(chip.key) ?? 0}`,
    }))
  }, [plan.activities])

  const handleOpenActivity = useCallback((code: string) => {
    void Taro.navigateTo({
      url: `/pages/prenatal/prenatal-edu-detail/index?code=${encodeURIComponent(code)}`,
    })
  }, [])

  const handleTypeFilter = useCallback((key: PrenatalEduTypeFilter) => {
    setTypeFilter(key)
  }, [])

  const handleToggleFavorite = useCallback(
    (activity: (typeof plan.activities)[number]) => {
      if (!babyId) {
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
    },
    [babyId, toggleFavorite],
  )

  const isFav = useCallback(
    (code: string) => favorites.some((item) => item.code === code),
    [favorites],
  )

  return (
    <View>
      <View className={styles.weekThemeCard}>
        <Text className={styles.balloon}>🤰</Text>
        <View className={styles.themeCopy}>
          <Text className={styles.themeTitle}>
            孕 {plan.pregnancyWeek} 周 · {plan.theme}
          </Text>
          <Text className={styles.themeDesc}>
            {plan.themeDescription || weeklyPlan.week.themeDescription}
          </Text>
        </View>
      </View>

      {favorites.length > 0 ? (
        <View className={styles.prenatalFavSection}>
          <Text className={styles.sectionTitle}>我的收藏（本地）</Text>
          <Text className={styles.prenatalFavHint}>
            收藏仅保存在本机，换设备不会同步，也不是打卡记录。
          </Text>
          {favorites.map((item) => (
            <PrenatalEduActivityCard
              key={`fav-${item.code}`}
              activity={{
                code: item.code,
                title: item.title,
                type: item.type,
                durationMin: item.durationMin,
                coverImage: item.coverImage,
                steps: [],
                safetyNote: '',
                sourceName: '',
                aiPrompt: '',
                partnerFriendly: false,
              }}
              isFavorite
              onOpen={handleOpenActivity}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </View>
      ) : null}

      {visibleTypeChips.length > 1 ? (
        <ScrollView className={styles.ageScroll} scrollX enhanced showScrollbar={false}>
          <View className={styles.ageList}>
            {visibleTypeChips.map((chip) => (
              <View
                key={chip.key}
                className={`${styles.ageChip} ${
                  typeFilter === chip.key ? styles.ageChipActive : ''
                }`}
                onClick={() => handleTypeFilter(chip.key)}
              >
                <Text>{chip.label}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : null}

      <View className={styles.prenatalCountCard}>
        <Text className={styles.prenatalCountTitle}>
          本周共 {plan.activities.length} 个胎教参考
        </Text>
        <Text className={styles.prenatalCountText}>
          分类只展示本周实际有内容的类型，避免为了凑分类而打扰你。
        </Text>
      </View>

      <Text className={styles.sectionTitle}>
        {typeFilter === 'all'
          ? '本周胎教（仅阅读，无需打卡）'
          : `当前分类（${filteredActivities.length} 条）`}
      </Text>
      {filteredActivities.length ? (
        filteredActivities.map((activity) => (
          <PrenatalEduActivityCard
            key={activity.code}
            activity={activity}
            isFavorite={isFav(activity.code)}
            onOpen={handleOpenActivity}
            onToggleFavorite={handleToggleFavorite}
          />
        ))
      ) : (
        <View className={styles.emptyPlan}>
          <Text className={styles.emptyText}>该分类下暂无活动，试试「全部」</Text>
        </View>
      )}
    </View>
  )
}
