/**
 * Tab1：本周计划（出生后）或胎教阅读（预产期）。
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import type { PlanItemView, WeeklyPlanView } from '../../../../api/education'
import { MODULE_EMOJI } from '../../constants'
import styles from '../../index.module.scss'
import { GamePlanCard } from '../shared/GamePlanCard'

export interface WeeklyPlanTabProps {
  weeklyPlan: WeeklyPlanView | null
  isGuest: boolean
  onRequireLogin: () => void
  onBrowseLibrary?: () => void
  onOpenPlan: (plan: PlanItemView) => void
  onJoinPlan: (plan: PlanItemView) => void
  onLeavePlan: (plan: PlanItemView) => void
  onInteractPlan: (plan: PlanItemView) => void
}

export function WeeklyPlanTab({
  weeklyPlan,
  isGuest,
  onRequireLogin,
  onBrowseLibrary,
  onOpenPlan,
  onJoinPlan,
  onLeavePlan,
  onInteractPlan,
}: WeeklyPlanTabProps) {
  if (isGuest) {
    return (
      <View className={styles.guestPanel}>
        <Text className={styles.guestTitle}>登录后生成专属本周计划</Text>
        <Text className={styles.guestText}>
          根据宝宝周龄安排每日小游戏，玩过后还能同步成长记录。
        </Text>
        <View className={styles.guestButton} onClick={onRequireLogin}>
          <Text>去登录</Text>
        </View>
      </View>
    )
  }

  if (!weeklyPlan) {
    return (
      <View className={styles.loadingBox}>
        <Text>正在生成本周计划...</Text>
      </View>
    )
  }

  if (weeklyPlan.mode === 'due' && weeklyPlan.prenatalPlan) {
    const plan = weeklyPlan.prenatalPlan
    return (
      <View>
        <View className={styles.weekThemeCard}>
          <Text className={styles.balloon}>🤰</Text>
          <View className={styles.themeCopy}>
            <Text className={styles.themeTitle}>
              孕 {plan.pregnancyWeek} 周 · {plan.theme}
            </Text>
            <Text className={styles.themeDesc}>{weeklyPlan.week.themeDescription}</Text>
          </View>
        </View>
        <Text className={styles.sectionTitle}>本周胎教（仅阅读，无需打卡）</Text>
        {plan.activities.map((activity) => (
          <View
            key={activity.code}
            className={styles.prenatalEduCard}
            onClick={() => {
              const steps = encodeURIComponent(JSON.stringify(activity.steps))
              void Taro.navigateTo({
                url:
                  `/pages/prenatal/prenatal-edu-detail/index?title=${encodeURIComponent(activity.title)}` +
                  `&durationMin=${activity.durationMin}` +
                  `&safetyNote=${encodeURIComponent(activity.safetyNote)}` +
                  `&sourceName=${encodeURIComponent(activity.sourceName)}` +
                  `&steps=${steps}`,
              })
            }}
          >
            <Text className={styles.prenatalEduTitle}>{activity.title}</Text>
            <Text className={styles.prenatalEduMeta}>
              约 {activity.durationMin} 分钟 · 点击查看步骤
            </Text>
          </View>
        ))}
      </View>
    )
  }

  if (weeklyPlan.mode === 'due' && weeklyPlan.emptyState) {
    return (
      <View className={styles.guestPanel}>
        <Text className={styles.guestTitle}>{weeklyPlan.emptyState.title}</Text>
        <Text className={styles.guestText}>{weeklyPlan.emptyState.content}</Text>
        {weeklyPlan.emptyState.actionType === 'browse_library' ? (
          <View
            className={styles.guestButton}
            onClick={onBrowseLibrary ?? onRequireLogin}
          >
            <Text>{weeklyPlan.emptyState.actionText}</Text>
          </View>
        ) : null}
      </View>
    )
  }

  const featured =
    weeklyPlan.today.featured ??
    weeklyPlan.plans.find((item) => item.scheduledDate === weeklyPlan.today.date) ??
    weeklyPlan.plans[0] ??
    null

  const weekendPlans = weeklyPlan.weekend.items ?? []
  const weekendDateSet = new Set(weeklyPlan.weekend.dates)

  const weekRecommendations = weeklyPlan.plans.filter(
    (item) =>
      item.id !== featured?.id && !weekendDateSet.has(item.scheduledDate),
  )

  return (
    <View>
      <View className={styles.weekThemeCard}>
        <Text className={styles.balloon}>🎈</Text>
        <View className={styles.themeCopy}>
          <Text className={styles.themeTitle}>
            第 {weeklyPlan.week.weekNumber} 周 · {weeklyPlan.week.themeTitle}
          </Text>
          <Text className={styles.themeDesc}>{weeklyPlan.week.themeDescription}</Text>
        </View>
        <Text className={styles.starDecor}>⭐</Text>
      </View>

      <View className={styles.progressCard}>
        {weeklyPlan.skillProgress.map((item) => {
          const percent = Math.min(100, Math.round((item.done / item.total) * 100))
          return (
            <View key={item.module} className={styles.progressRow}>
              <Text className={styles.progressIcon}>
                {MODULE_EMOJI[item.module] ?? '⭐'}
              </Text>
              <View className={styles.progressBody}>
                <Text className={styles.progressLabel}>{item.label}</Text>
                <View className={styles.progressTrack}>
                  <View className={styles.progressFill} style={{ width: `${percent}%` }} />
                </View>
              </View>
              <Text className={styles.progressText}>
                {item.done}/{item.total}
              </Text>
            </View>
          )
        })}
      </View>

      <Text className={styles.sectionTitle}>今天（{weeklyPlan.today.weekdayLabel}）</Text>
      {featured ? (
        <GamePlanCard
          plan={featured}
          variant='large'
          onOpen={onOpenPlan}
          onJoin={onJoinPlan}
          onLeave={onLeavePlan}
          onInteract={onInteractPlan}
        />
      ) : (
        <View className={styles.emptyPlan}>
          <Text className={styles.emptyText}>今天暂无排期，可从下方推荐中选择</Text>
        </View>
      )}

      {weekRecommendations.length ? (
        <>
          <Text className={styles.sectionTitle}>
            本周推荐（{weekRecommendations.length} 个）
          </Text>
          <View className={styles.sideGrid}>
            {weekRecommendations.map((item) => (
              <GamePlanCard
                key={item.id}
                plan={item}
                onOpen={onOpenPlan}
                onJoin={onJoinPlan}
                onLeave={onLeavePlan}
                onInteract={onInteractPlan}
              />
            ))}
          </View>
        </>
      ) : null}

      <Text className={styles.sectionTitle}>周末活动（周六 - 周日）</Text>
      {weekendPlans.length ? (
        <View className={styles.weekendGrid}>
          {weekendPlans.map((item) => (
            <GamePlanCard
              key={item.id}
              plan={item}
              onOpen={onOpenPlan}
              onJoin={onJoinPlan}
              onLeave={onLeavePlan}
              onInteract={onInteractPlan}
            />
          ))}
        </View>
      ) : (
        <View className={styles.weekendHintBox}>
          <Text className={styles.weekendHintText}>{weeklyPlan.weekend.hint}</Text>
        </View>
      )}
    </View>
  )
}
