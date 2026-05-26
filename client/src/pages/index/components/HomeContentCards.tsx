/**
 * 首页主内容卡片：里程碑、FAQ、游戏、今日行动、简报、语录
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { HomeDashboard } from '../../../api/home'
import { HOME_ASSETS } from '../constants'
import styles from '../index.module.scss'
import { resolveTodayActionIcon } from '../utils/home-ui'

export interface HomeContentCardsProps {
  dashboard: HomeDashboard
  milestoneBurst: boolean
  onMilestoneAchieve: () => void
  onNavigateGame: () => void
  onRefreshQuote: () => void
  onOpenBriefing: () => void
}

export function HomeContentCards({
  dashboard,
  milestoneBurst,
  onMilestoneAchieve,
  onNavigateGame,
  onRefreshQuote,
  onOpenBriefing,
}: HomeContentCardsProps) {
  return (
    <>
      <View className={styles.mainCard}>
        <MediaImage className={styles.cardIcon} src={HOME_ASSETS.milestone} mode='aspectFit' />
        <View className={styles.cardBody}>
          <Text className={styles.cardTitle}>{dashboard.milestoneCard.title}</Text>
          <Text className={styles.cardText}>{dashboard.milestoneCard.content}</Text>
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

      <View className={styles.mainCard}>
        <MediaImage className={styles.cardIcon} src={HOME_ASSETS.faq} mode='aspectFit' />
        <View className={styles.cardBodyWide}>
          <Text className={styles.cardTitle}>{dashboard.faqCard.title}</Text>
          <Text className={styles.cardText}>{dashboard.faqCard.content}</Text>
          <View className={styles.faqActions}>
            {dashboard.faqCard.actions.map((action) => (
              <View key={action.text} className={styles.smallButton}>
                <Text>{action.text}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View className={styles.mainCard}>
        <MediaImage className={styles.cardIcon} src={HOME_ASSETS.game} mode='aspectFit' />
        <View className={styles.cardBody}>
          <Text className={styles.cardTitle}>本周的亲子时光：一起玩个游戏吧</Text>
          <Text className={styles.cardText}>{dashboard.gameCard.description}</Text>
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
