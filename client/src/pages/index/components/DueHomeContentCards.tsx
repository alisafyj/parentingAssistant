/**
 * 预产期模式首页内容区：孕期卡片、今日提示、语录
 */
import { Text, View } from '@tarojs/components'
import type { DueHomeDashboard, DueTodayActionType } from '../../../api/home'
import styles from '../index.module.scss'

export interface DueHomeContentCardsProps {
  dashboard: DueHomeDashboard
  onTodayActionClick: (type: DueTodayActionType) => void
  onRefreshQuote: () => void
}

export function DueHomeContentCards({
  dashboard,
  onTodayActionClick,
  onRefreshQuote,
}: DueHomeContentCardsProps) {
  const cards = [
    dashboard.prenatalCards.babyChange,
    dashboard.prenatalCards.motherChange,
    dashboard.prenatalCards.prepareTask,
  ]

  return (
    <>
      {dashboard.birthTransition ? (
        <View className={styles.mainCard}>
          <View className={styles.cardBodyWide}>
            <Text className={styles.cardTitle}>{dashboard.birthTransition.title}</Text>
            <Text className={styles.cardText}>{dashboard.birthTransition.content}</Text>
          </View>
        </View>
      ) : null}

      {cards.map((card) => (
        <View key={card.title} className={styles.mainCard}>
          <View className={styles.cardBodyWide}>
            <Text className={styles.cardTitle}>{card.title}</Text>
            <Text className={styles.cardText}>{card.content}</Text>
            <Text className={styles.cardMeta}>来源：{card.sourceName}</Text>
          </View>
        </View>
      ))}

      <View className={styles.mainCard}>
        <View className={styles.cardBodyWide}>
          <Text className={styles.cardTitle}>待产包</Text>
          <Text className={styles.cardText}>
            {dashboard.hospitalBagSummary.progressText}
          </Text>
        </View>
        <View
          className={styles.pillButton}
          onClick={() => onTodayActionClick('hospital_bag')}
        >
          <Text>去整理</Text>
        </View>
      </View>

      <View className={styles.noteCard}>
        <View className={styles.todayTag}>
          <Text>今日提示</Text>
        </View>
        {dashboard.todayActions.map((action) => (
          <View key={action.id} className={styles.actionRow}>
            <Text className={styles.actionText}>{action.text}</Text>
            <Text
              className={styles.actionLink}
              onClick={() => onTodayActionClick(action.type)}
            >
              {action.actionText} ›
            </Text>
          </View>
        ))}
      </View>

      <View className={styles.quoteCard}>
        <Text className={styles.quoteText}>{dashboard.quote.text}</Text>
        <View className={styles.quoteRefresh} onClick={() => void onRefreshQuote()}>
          <Text>换一句</Text>
        </View>
      </View>

      <Text className={styles.disclaimer}>
        本工具仅提供健康科普信息，不构成医疗建议或诊断。
      </Text>
    </>
  )
}
