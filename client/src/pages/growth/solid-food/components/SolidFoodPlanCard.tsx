/**
 * 辅食计划主卡片：食物组合、已吃按钮、反应选择与信息卡。
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Fragment } from 'react'
import { MediaImage } from '../../../../components/base/MediaImage'
import type {
  MealPlanItemView,
  SolidFoodReaction,
  SolidFoodWeeklyPlanView,
} from '../../../../api/nutrition'
import { extractFoodNames } from '../food-avatar'
import styles from '../index.module.scss'
import { FoodAvatar } from './FoodAvatar'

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
  const names = extractFoodNames(plan)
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
  onOpenTrials: () => void
}

export function SolidFoodPlanCard({
  plan,
  currentPlan,
  selectedReaction,
  onReaction,
  onEat,
  onPhoto,
  onOpenTrials,
}: SolidFoodPlanCardProps) {
  const foodNames = extractFoodNames(currentPlan)
  const hasPhoto = Boolean(currentPlan?.photoUrl)

  function handlePreviewPhoto(): void {
    if (!currentPlan?.photoUrl) {
      return
    }
    void Taro.previewImage({
      urls: [currentPlan.photoUrl],
      current: currentPlan.photoUrl,
    })
  }

  return (
    <>
      <View className={styles.planCard}>
        <Text className={styles.todayTitle}>
          ☀️ 今天（{currentPlan?.weekdayLabel ?? '本周'}） · 尝试新食物
        </Text>

        <View className={styles.foodRow}>
          <View className={styles.foodVisual}>
            {foodNames.length ? (
              foodNames.map((name, index) => (
                <Fragment key={`${name}-${index}`}>
                  {index > 0 ? <Text className={styles.plus}>+</Text> : null}
                  <FoodAvatar
                    name={name}
                    category={currentPlan?.category}
                    size='lg'
                    showNewBadge={
                      Boolean(currentPlan?.isNewFood) &&
                      index === foodNames.length - 1
                    }
                  />
                </Fragment>
              ))
            ) : (
              <FoodAvatar name='暂无计划' size='lg' />
            )}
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
          <Text>{hasPhoto ? '已记录 · 查看 / 更换' : '拍照记录互动'}</Text>
        </View>
        {hasPhoto && currentPlan?.photoUrl ? (
          <View className={styles.planPhotoThumbWrap} onClick={handlePreviewPhoto}>
            <MediaImage
              className={styles.planPhotoThumb}
              src={currentPlan.photoUrl}
              mode='aspectFill'
            />
            {currentPlan.photoNote ? (
              <Text className={styles.planPhotoThumbNote}>{currentPlan.photoNote}</Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <View className={`${styles.infoCard} ${styles.tipCard}`}>
        <Text className={styles.infoIcon}>💡</Text>
        <Text>建议：{currentPlan?.introTip ?? plan?.tips[0] ?? '少量尝试，观察宝宝反应。'}</Text>
      </View>
      <View
        className={`${styles.infoCard} ${styles.progressCard} ${styles.progressCardClickable}`}
        onClick={onOpenTrials}
      >
        <Text className={styles.infoIcon}>▮</Text>
        <View className={styles.progressCardBody}>
          <Text>
            排敏进度：本周新食物 {plan?.progress.newFoodCount ?? 0} 种 · 累计已尝试{' '}
            {plan?.progress.triedFoodCount ?? 0} 种
          </Text>
          {(plan?.progress.pausedCount ?? 0) > 0 ? (
            <Text className={styles.progressSub}>
              其中 {plan?.progress.pausedCount} 种需观察或已暂停
            </Text>
          ) : null}
        </View>
        <Text className={styles.progressChevron}>›</Text>
      </View>
      <View className={`${styles.infoCard} ${styles.aiCard}`}>
        <Text className={styles.infoIcon}>🤖</Text>
        <Text>AI 智能建议：根据宝宝反馈，下周建议继续安排低敏蔬菜泥。</Text>
      </View>
    </>
  )
}
