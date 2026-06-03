/**
 * 首页主内容卡片：里程碑、FAQ、游戏、今日行动、简报、语录
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { BornHomeDashboard, TodayActionType } from '../../../api/home'
import { HOME_ASSETS } from '../constants'
import styles from '../index.module.scss'
import { resolveTodayActionIcon } from '../utils/home-ui'
import {
  navigateToCareTopicDetail,
  navigateToGrowthCareGuide,
} from '../utils/care-navigation'

export interface HomeContentCardsProps {
  dashboard: BornHomeDashboard
  milestoneBurst: boolean
  onMilestoneAchieve: () => void
  onMilestoneCardClick: () => void
  onFaqActionClick: (action: { text: string; type: string }) => void
  onTodayActionClick: (
    type: TodayActionType,
    scheduleItemId?: string,
    gameId?: string,
  ) => void
  onNavigateGame: () => void
  onRefreshQuote: () => void
  onOpenBriefing: () => void
}

function formatAchievedDate(ymd?: string): string | null {
  if (!ymd) {
    return null
  }
  const parts = ymd.split('-')
  if (parts.length !== 3) {
    return null
  }
  return `记录于 ${Number(parts[1])} 月 ${Number(parts[2])} 日`
}

export function HomeContentCards({
  dashboard,
  milestoneBurst,
  onMilestoneAchieve,
  onMilestoneCardClick,
  onFaqActionClick,
  onTodayActionClick,
  onNavigateGame,
  onRefreshQuote,
  onOpenBriefing,
}: HomeContentCardsProps) {
  const achievedDateLabel = formatAchievedDate(dashboard.milestoneCard.achievedDate)

  return (
    <>
      <View className={styles.mainCard}>
        <MediaImage className={styles.cardIcon} src={HOME_ASSETS.milestone} mode='aspectFit' />
        <View className={styles.cardBody} onClick={onMilestoneCardClick}>
          <Text className={styles.cardTitle}>{dashboard.milestoneCard.title}</Text>
          <Text className={styles.cardText}>{dashboard.milestoneCard.content}</Text>
          {achievedDateLabel ? (
            <Text className={styles.cardMeta}>{achievedDateLabel}</Text>
          ) : null}
        </View>
        <View
          className={[
            styles.pillButton,
            dashboard.milestoneCard.achieved ? styles.pillDone : '',
            milestoneBurst ? styles.pillBurst : '',
          ].join(' ')}
          onClick={() => void onMilestoneAchieve()}
        >
          <Text>{dashboard.milestoneCard.achieved ? '已记录 ✓' : '已发生！🎉'}</Text>
        </View>
      </View>

      {dashboard.careWeeklyTip ? (
        <View className={styles.mainCard}>
          <MediaImage
            className={styles.cardIcon}
            src={HOME_ASSETS.careWeekly}
            mode='aspectFit'
          />
          <View
            className={styles.cardBody}
            onClick={() =>
              navigateToCareTopicDetail(dashboard.careWeeklyTip!.code, {
                babyId: dashboard.baby.id,
              })
            }
          >
            <Text className={styles.cardTitle}>本周照护提示</Text>
            <Text className={styles.cardText}>{dashboard.careWeeklyTip.title}</Text>
            <Text className={styles.cardMeta}>{dashboard.careWeeklyTip.summary}</Text>
          </View>
          <View
            className={styles.pillButton}
            onClick={() => navigateToGrowthCareGuide('baby')}
          >
            <Text>查看全部</Text>
          </View>
        </View>
      ) : null}

      <View className={styles.mainCard}>
        <MediaImage className={styles.cardIcon} src={HOME_ASSETS.faq} mode='aspectFit' />
        <View className={styles.cardBodyWide}>
          <Text className={styles.cardTitle}>{dashboard.faqCard.title}</Text>
          <Text className={styles.cardText}>{dashboard.faqCard.content}</Text>
          <View className={styles.faqActions}>
            {dashboard.faqCard.actions.map((action) => (
              <View
                key={action.text}
                className={styles.smallButton}
                onClick={() => onFaqActionClick(action)}
              >
                <Text>{action.text}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View className={styles.mainCard}>
        <MediaImage className={styles.cardIcon} src={HOME_ASSETS.game} mode='aspectFit' />
        <View className={styles.cardBody}>
          <Text className={styles.cardTitle}>
            {dashboard.gameCard.title
              ? `本周的亲子时光：${dashboard.gameCard.title}`
              : '本周的亲子时光'}
          </Text>
          <Text className={styles.cardText}>
            {dashboard.gameCard.description || '根据宝宝周龄推荐亲子小游戏'}
          </Text>
        </View>
        <View className={styles.pillButton} onClick={onNavigateGame}>
          <Text>开始游戏</Text>
        </View>
      </View>

      <View className={styles.noteCard}>
        <View className={styles.todayTag}>
          <Text>今天</Text>
        </View>
        {dashboard.todayActions.slice(0, 3).map((action) => (
          <View key={action.id} className={styles.actionRow}>
            <MediaImage
              className={styles.actionIcon}
              src={resolveTodayActionIcon(action.type)}
              mode='aspectFit'
            />
            <Text className={styles.actionText}>{action.text}</Text>
            <Text
              className={[
                styles.actionLink,
                action.type === 'game' ? styles.actionLinkBlue : '',
                action.type === 'sleep' ? styles.actionLinkPurple : '',
              ].join(' ')}
              onClick={() =>
                onTodayActionClick(action.type, action.id, action.gameId)
              }
            >
              {action.actionText} ›
            </Text>
          </View>
        ))}
      </View>

      <View className={styles.reportButton} onClick={onOpenBriefing}>
        <MediaImage className={styles.reportIcon} src={HOME_ASSETS.share} mode='aspectFit' />
        <Text>生成今日育儿简报</Text>
      </View>

      <View className={styles.quoteCard}>
        <MediaImage className={styles.quoteBg} src={HOME_ASSETS.quoteBg} mode='aspectFill' />
        <Text className={styles.quoteText}>{dashboard.quote.text}</Text>
        <View className={styles.quoteRefresh} onClick={() => void onRefreshQuote()}>
          <MediaImage className={styles.refreshIcon} src={HOME_ASSETS.refresh} mode='aspectFit' />
          <Text>换一句</Text>
        </View>
      </View>

      <Text className={styles.disclaimer}>
        本工具仅提供健康科普信息，不构成医疗建议或诊断。
      </Text>
    </>
  )
}
