/**
 * Tab3：我的计划。
 */
import { Text, View } from '@tarojs/components'
import type { PlanItemView } from '../../../../api/education'
import styles from '../../index.module.scss'
import { GamePlanCard } from '../shared/GamePlanCard'

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export interface MyPlanTabProps {
  items: PlanItemView[]
  isGuest: boolean
  onRequireLogin: () => void
  onGoWeekly: () => void
  onOpenPlan: (plan: PlanItemView) => void
  onInteractPlan: (plan: PlanItemView) => void
}

function currentWeekDates(): Array<{ label: string; day: number; active: boolean }> {
  const today = new Date()
  const weekday = today.getDay()
  const diff = weekday === 0 ? -6 : 1 - weekday
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff)
  return WEEK_LABELS.map((label, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return {
      label,
      day: date.getDate(),
      active: date.toDateString() === today.toDateString(),
    }
  })
}

export function MyPlanTab({
  items,
  isGuest,
  onRequireLogin,
  onGoWeekly,
  onOpenPlan,
  onInteractPlan,
}: MyPlanTabProps) {
  if (isGuest) {
    return (
      <View className={styles.guestPanel}>
        <Text className={styles.guestTitle}>登录后查看我的计划</Text>
        <Text className={styles.guestText}>加入本周小游戏后，会在这里形成每日清单。</Text>
        <View className={styles.guestButton} onClick={onRequireLogin}>
          <Text>去登录</Text>
        </View>
      </View>
    )
  }

  const days = currentWeekDates()

  return (
    <View>
      <View className={styles.calendarStrip}>
        {days.map((day) => (
          <View
            key={day.label}
            className={`${styles.calendarDay} ${day.active ? styles.calendarDayActive : ''}`}
          >
            <Text className={styles.calendarLabel}>{day.label}</Text>
            <Text className={styles.calendarDate}>{day.day}</Text>
            <Text className={styles.calendarDot}>•</Text>
          </View>
        ))}
      </View>

      <Text className={styles.sectionTitle}>今日游戏清单</Text>
      {items.length ? (
        <View className={styles.mineList}>
          {items.map((item) => (
            <GamePlanCard
              key={item.id}
              plan={item}
              variant='mine'
              onOpen={onOpenPlan}
              onInteract={onInteractPlan}
            />
          ))}
        </View>
      ) : (
        <View className={styles.emptyPlan}>
          <Text className={styles.emptyIcon}>⭐</Text>
          <Text className={styles.emptyTitle}>今天还没有安排</Text>
          <Text className={styles.emptyText}>去本周计划挑一个小游戏吧</Text>
        </View>
      )}

      <View className={styles.weeklyCta} onClick={onGoWeekly}>
        <Text>还想玩更多？去「本周计划」看看吧 →</Text>
      </View>
    </View>
  )
}
