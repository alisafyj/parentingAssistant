/**
 * Tab3：我的计划。
 */
import { Text, View } from '@tarojs/components'
import type { PlanItemView } from '../../../../api/education'
import type { WeekCalendarDay } from '../../utils/week-calendar'
import styles from '../../index.module.scss'
import { GamePlanCard } from '../shared/GamePlanCard'

export interface MyPlanTabProps {
  items: PlanItemView[]
  calendarDays: WeekCalendarDay[]
  isGuest: boolean
  onRequireLogin: () => void
  onSelectDate: (ymd: string) => void
  onGoWeekly: () => void
  onOpenPlan: (plan: PlanItemView) => void
  onLeavePlan: (plan: PlanItemView) => void
  onInteractPlan: (plan: PlanItemView) => void
}

export function MyPlanTab({
  items,
  calendarDays,
  isGuest,
  onRequireLogin,
  onSelectDate,
  onGoWeekly,
  onOpenPlan,
  onLeavePlan,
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

  return (
    <View>
      <View className={styles.calendarStrip}>
        {calendarDays.map((day) => (
          <View
            key={day.ymd}
            className={`${styles.calendarDay} ${day.active ? styles.calendarDayActive : ''}`}
            onClick={() => onSelectDate(day.ymd)}
          >
            <Text className={styles.calendarWeekday}>{day.weekdayLabel}</Text>
            <Text className={styles.calendarDate}>{day.day}</Text>
          </View>
        ))}
      </View>

      <Text className={styles.sectionTitle}>当日游戏清单</Text>
      {items.length ? (
        <View className={styles.mineList}>
          {items.map((item) => (
            <GamePlanCard
              key={item.id}
              plan={item}
              variant='mine'
              onOpen={onOpenPlan}
              onLeave={onLeavePlan}
              onInteract={onInteractPlan}
            />
          ))}
        </View>
      ) : (
        <View className={styles.emptyPlan}>
          <Text className={styles.emptyIcon}>⭐</Text>
          <Text className={styles.emptyTitle}>这一天还没有安排</Text>
          <Text className={styles.emptyText}>去本周计划挑一个小游戏吧</Text>
        </View>
      )}

      <View className={styles.weeklyCta} onClick={onGoWeekly}>
        <Text>还想玩更多？去「本周计划」看看吧 →</Text>
      </View>
    </View>
  )
}
