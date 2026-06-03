/**
 * 预产期模式首页内容区：温馨卡片、今日提示、孕期心语与陪伴语
 */
import { Text, View } from '@tarojs/components'
import type { DueHomeDashboard, DueTodayActionType } from '../../../api/home'
import styles from '../index.module.scss'
import { resolvePrenatalCardIcon } from '../utils/due-home-ui'
import {
  navigateToCareTopicDetail,
  navigateToGrowthCareGuide,
} from '../utils/care-navigation'

export interface DueHomeContentCardsProps {
  dashboard: DueHomeDashboard
  onTodayActionClick: (type: DueTodayActionType) => void
  onRefreshQuote: () => void
  onOpenWeekDetail: () => void
  onOpenPrenatalEdu: () => void
}

export function DueHomeContentCards({
  dashboard,
  onTodayActionClick,
  onRefreshQuote,
  onOpenWeekDetail,
  onOpenPrenatalEdu,
}: DueHomeContentCardsProps) {
  const cards = [
    dashboard.prenatalCards.babyChange,
    dashboard.prenatalCards.motherChange,
    dashboard.prenatalCards.prepareTask,
  ]

  const weekLabel =
    dashboard.baby.pregnancyWeek != null
      ? `当前浏览 · 孕 ${dashboard.baby.pregnancyWeek} 周`
      : '孕期科普参考'

  return (
    <View className={styles.dueContent}>
      <View className={styles.dueIntroChip}>
        <Text className={styles.dueIntroEmoji}>🌸</Text>
        <Text className={styles.dueIntroText}>{weekLabel}</Text>
      </View>

      {dashboard.careWeeklyTip ? (
        <View className={styles.dueHighlightCard}>
          <Text className={styles.dueHighlightKicker}>本周照护提示</Text>
          <Text className={styles.dueHighlightTitle}>
            {dashboard.careWeeklyTip.title}
          </Text>
          <Text className={styles.dueHighlightText}>
            {dashboard.careWeeklyTip.summary}
          </Text>
          <View className={styles.dueActionRow}>
            <Text
              className={styles.dueActionLink}
              onClick={() =>
                navigateToCareTopicDetail(dashboard.careWeeklyTip!.code, {
                  babyId: dashboard.baby.id,
                })
              }
            >
              阅读详情
            </Text>
            <Text
              className={styles.dueActionLink}
              onClick={() => navigateToGrowthCareGuide('maternal')}
            >
              查看全部
            </Text>
          </View>
        </View>
      ) : null}

      {dashboard.birthTransition ? (
        <View className={styles.dueHighlightCard}>
          <Text className={styles.dueHighlightKicker}>温馨提示</Text>
          <Text className={styles.dueHighlightTitle}>
            {dashboard.birthTransition.title}
          </Text>
          <Text className={styles.dueHighlightText}>
            {dashboard.birthTransition.content}
          </Text>
          <View
            className={styles.duePillButton}
            onClick={() => onTodayActionClick('birth_transition')}
          >
            <Text>{dashboard.birthTransition.actionText}</Text>
          </View>
        </View>
      ) : null}

      <View className={styles.dueMainCard}>
        <View className={styles.dueCardIconWrap}>
          <Text className={styles.dueCardIcon}>🎵</Text>
        </View>
        <View className={styles.dueCardBody}>
          <Text className={styles.dueCardTitle}>
            本周胎教 · 孕 {dashboard.prenatalEduSummary.pregnancyWeek} 周
          </Text>
          <Text className={styles.dueCardText}>{dashboard.prenatalEduSummary.theme}</Text>
          <Text className={styles.dueCardHint}>
            {dashboard.prenatalEduSummary.activityCount} 条活动可参考 · 无需打卡
          </Text>
          <Text className={styles.dueActionLink} onClick={onOpenPrenatalEdu}>
            去看本周胎教 ›
          </Text>
        </View>
      </View>

      {cards.map((card, index) => (
        <View key={card.title} className={styles.dueMainCard}>
          <View className={styles.dueCardIconWrap}>
            <Text className={styles.dueCardIcon}>{resolvePrenatalCardIcon(index)}</Text>
          </View>
          <View className={styles.dueCardBody}>
            <Text className={styles.dueCardTitle}>{card.title}</Text>
            <Text className={styles.dueCardText}>{card.content}</Text>
            <Text className={styles.dueCardMeta}>参考：{card.sourceName}</Text>
            {index === 0 ? (
              <Text className={styles.dueActionLink} onClick={onOpenWeekDetail}>
                查看本周详情 ›
              </Text>
            ) : null}
          </View>
        </View>
      ))}

      <View className={styles.dueMainCard}>
        <View className={styles.dueCardIconWrap}>
          <Text className={styles.dueCardIcon}>🎒</Text>
        </View>
        <View className={styles.dueCardBody}>
          <Text className={styles.dueCardTitle}>待产包进度</Text>
          <Text className={styles.dueCardText}>
            {dashboard.hospitalBagSummary.progressText}
          </Text>
          <Text className={styles.dueCardHint}>提前分批整理，入院前与医院清单核对</Text>
        </View>
        <View
          className={styles.duePillButton}
          onClick={() => onTodayActionClick('hospital_bag')}
        >
          <Text>去整理</Text>
        </View>
      </View>

      {dashboard.todayActions.length ? (
        <View className={styles.dueNoteCard}>
          <View className={styles.dueTodayTag}>
            <Text>今日提醒</Text>
          </View>
          <View className={styles.dueNoteBody}>
            {dashboard.todayActions.map((action) => (
              <View key={action.id} className={styles.dueActionRow}>
                <Text className={styles.dueActionText}>{action.text}</Text>
                <Text
                  className={styles.dueActionLink}
                  onClick={() => onTodayActionClick(action.type)}
                >
                  {action.actionText} ›
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View className={styles.dueQuoteCard}>
        <Text className={styles.dueQuoteLabel}>今日心语</Text>
        <Text className={styles.dueQuoteText}>{dashboard.quote.text}</Text>
        <View className={styles.dueQuoteRefresh} onClick={() => void onRefreshQuote()}>
          <Text>换一句心语</Text>
        </View>
      </View>

      <View
        className={styles.dueBornEntry}
        onClick={() => onTodayActionClick('birth_transition')}
      >
        <Text className={styles.dueBornEntryText}>宝宝提前出生了？登记出生日期 ›</Text>
      </View>

      <Text className={styles.dueLegalNote}>
        本工具仅提供健康科普信息，不构成医疗建议或诊断。如有不适请及时就医。
      </Text>
    </View>
  )
}
