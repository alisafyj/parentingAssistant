/**
 * 早教计划/游戏通用卡片。
 */
import { Text, View } from '@tarojs/components'
import type { PlanItemView } from '../../../../api/education'
import { ContentCoverImage } from '../../../../components/business/ContentCoverImage'
import { MODULE_EMOJI } from '../../constants'
import styles from '../../index.module.scss'
import { planStatusClassKey, planStatusLabel } from '../../utils/plan-status-ui'

export interface GamePlanCardProps {
  plan: PlanItemView
  variant?: 'large' | 'small' | 'mine'
  onOpen: (plan: PlanItemView) => void
  onJoin?: (plan: PlanItemView) => void
  onLeave?: (plan: PlanItemView) => void
  onInteract?: (plan: PlanItemView) => void
}

export function GamePlanCard({
  plan,
  variant = 'small',
  onOpen,
  onJoin,
  onLeave,
  onInteract,
}: GamePlanCardProps) {
  const statusKey = planStatusClassKey(plan.status)
  const isLarge = variant === 'large'
  const isMine = variant === 'mine'

  return (
    <View
      className={`${styles.planCard} ${isLarge ? styles.planCardLarge : ''} ${
        isMine ? styles.planCardMine : ''
      } ${styles[statusKey]}`}
      onClick={() => onOpen(plan)}
    >
      <View className={styles.planCover}>
        <ContentCoverImage
          src={plan.coverImage}
          fallbackText={MODULE_EMOJI[plan.module ?? ''] ?? '⭐'}
          imageClassName={styles.planCoverImage}
          wrapClassName={styles.planCoverEmoji}
          animated
        />
      </View>
      <View className={styles.planInfo}>
        <Text className={styles.planTitle}>{plan.title}</Text>
        <Text className={styles.modulePill}>{plan.moduleLabel}</Text>
        {isLarge ? (
          <Text className={styles.planDesc}>{plan.description ?? plan.purpose}</Text>
        ) : null}
        <Text className={styles.durationText}>
          ⏱ {plan.durationMin ?? 10}分钟
        </Text>
      </View>
      <View className={styles.planActionArea}>
        {plan.status === 'interacted' ? (
          <Text className={styles.doneMark}>✓</Text>
        ) : null}
        {plan.status === 'planned' && onJoin ? (
          <View
            className={styles.circleButton}
            onClick={(event) => {
              event.stopPropagation()
              void onJoin(plan)
            }}
          >
            <Text>＋</Text>
          </View>
        ) : null}
        {plan.status === 'joined' && onLeave ? (
          <View
            className={styles.leaveButton}
            onClick={(event) => {
              event.stopPropagation()
              void onLeave(plan)
            }}
          >
            <Text>取消</Text>
          </View>
        ) : null}
        {(plan.status === 'joined' || (isLarge && plan.status === 'planned')) &&
        onInteract ? (
          <View
            className={styles.tryButton}
            onClick={(event) => {
              event.stopPropagation()
              onInteract(plan)
            }}
          >
            <Text>{isLarge ? '今天试试这个' : '开始互动'} ›</Text>
          </View>
        ) : null}
        {isMine ? <Text className={styles.statusText}>{planStatusLabel(plan.status)}</Text> : null}
      </View>
    </View>
  )
}
