/**
 * 辅食计划主卡片：食物组合、已吃按钮、反应选择与信息卡。
 */
import { Text, View } from '@tarojs/components'
import type {
  MealPlanItemView,
  SolidFoodReaction,
  SolidFoodWeeklyPlanView,
} from '../../../../api/nutrition'
import styles from '../index.module.scss'

const REACTION_OPTIONS: Array<{
  key: SolidFoodReaction
  icon: string
  label: string
}> = [
  { key: 'none', icon: '🙂', label: '无异常' },
  { key: 'rash', icon: '😟', label: '皮疹' },
  { key: 'diarrhea', icon: '🌀', label: '腹泻' },
]

function ingredientLabel(plan: MealPlanItemView | null): string {
  if (!plan) {
    return '今日暂无计划'
  }
  const names = plan.ingredients
    .map((item) => (typeof item.name === 'string' ? item.name : ''))
    .filter(Boolean)
  if (names.length > 1) {
    return names.join(' + ')
  }
  return plan.foodName
}

export interface SolidFoodPlanCardProps {
  plan: SolidFoodWeeklyPlanView | null
  currentPlan: MealPlanItemView | null
  selectedReaction: SolidFoodReaction
  onReaction: (reaction: SolidFoodReaction) => void
  onEat: () => void
  onPhoto: () => void
}

export function SolidFoodPlanCard({
  plan,
  currentPlan,
  selectedReaction,
  onReaction,
  onEat,
  onPhoto,
}: SolidFoodPlanCardProps) {
  return (
    <>
      <View className={styles.planCard}>
        <Text className={styles.todayTitle}>
          ☀️ 今天（{currentPlan?.weekdayLabel ?? '本周'}） · 尝试新食物
        </Text>

        <View className={styles.foodRow}>
          <View className={styles.foodVisual}>
            <View className={styles.riceBowl} />
            <Text className={styles.plus}>+</Text>
            <View className={styles.carrotBowl}>
              {currentPlan?.isNewFood ? <Text className={styles.newBadge}>新</Text> : null}
            </View>
          </View>
          <View className={styles.foodInfo}>
            <Text className={styles.foodName}>{ingredientLabel(currentPlan)}</Text>
            <Text className={styles.amountTag}>
              量：{currentPlan?.amount ?? '--'}g（约 3 勺）
            </Text>
          </View>
        </View>

        <View className={styles.eatButton} onClick={onEat}>
          <Text className={styles.checkIcon}>✓</Text>
          <Text>{currentPlan?.status === 'eaten' ? '更新已吃记录' : '标记已吃'}</Text>
        </View>

        <View className={styles.reactionBlock}>
          <Text className={styles.blockLabel}>宝宝反应（快速选择）</Text>
          <View className={styles.reactionGrid}>
            {REACTION_OPTIONS.map((item) => (
              <View
                key={item.key}
                className={`${styles.reactionCard} ${
                  selectedReaction === item.key ? styles.reactionActive : ''
                }`}
                onClick={() => onReaction(item.key)}
              >
                <Text className={styles.reactionIcon}>{item.icon}</Text>
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className={styles.photoButton} onClick={onPhoto}>
          <Text>📷</Text>
          <Text>拍照记录互动</Text>
        </View>
      </View>

      <View className={`${styles.infoCard} ${styles.tipCard}`}>
        <Text className={styles.infoIcon}>💡</Text>
        <Text>建议：{currentPlan?.introTip ?? plan?.tips[0] ?? '少量尝试，观察宝宝反应。'}</Text>
      </View>
      <View className={`${styles.infoCard} ${styles.progressCard}`}>
        <Text className={styles.infoIcon}>▮</Text>
        <Text>
          排敏进度：本周已尝试 {plan?.progress.newFoodCount ?? 0} 种新食物，累计{' '}
          {plan?.progress.triedFoodCount ?? 0} 种。
        </Text>
      </View>
      <View className={`${styles.infoCard} ${styles.aiCard}`}>
        <Text className={styles.infoIcon}>🤖</Text>
        <Text>AI 智能建议：根据宝宝反馈，下周建议继续安排低敏蔬菜泥。</Text>
      </View>
    </>
  )
}
