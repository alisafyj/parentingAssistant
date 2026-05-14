import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import { listBabies } from '../../api/baby'
import {
  achieveMilestone,
  getHomeDashboard,
  refreshHomeQuote,
  type HomeDashboard,
  type TodayActionType,
  type WeekDotState,
} from '../../api/home'
import { useAppContext } from '../../context/AppContext'
import styles from './index.module.scss'

const HOME_ASSET_DIR = '/assets/home'
const ASSETS = {
  topBg: `${HOME_ASSET_DIR}/home_top_bg.png`,
  milestone: `${HOME_ASSET_DIR}/icon_milestone_star.png`,
  faq: `${HOME_ASSET_DIR}/icon_faq_question.png`,
  game: `${HOME_ASSET_DIR}/icon_game_controller.png`,
  vaccine: `${HOME_ASSET_DIR}/icon_vaccine_syringe.png`,
  voice: `${HOME_ASSET_DIR}/icon_voice_note.png`,
  sleep: `${HOME_ASSET_DIR}/icon_sleep_moon.png`,
  share: `${HOME_ASSET_DIR}/icon_share_up.png`,
  refresh: `${HOME_ASSET_DIR}/icon_refresh_change.png`,
  quoteBg: `${HOME_ASSET_DIR}/encouragement_card_bg.png`,
} as const

function getStatusBarHeight(): number {
  try {
    return Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    return 0
  }
}

function actionIcon(type: TodayActionType | string): string {
  if (type === 'vaccine') {
    return ASSETS.vaccine
  }
  if (type === 'game') {
    return ASSETS.voice
  }
  if (type === 'sleep') {
    return ASSETS.sleep
  }
  return ASSETS.voice
}

function dotClass(dot: WeekDotState): string {
  if (dot === 'today') {
    return styles.weekDotToday
  }
  if (dot === 'past') {
    return styles.weekDotPast
  }
  return styles.weekDotFuture
}

export default function Index() {
  const { currentBaby, setCurrentBaby, isGuest } = useAppContext()
  const statusBarHeight = useMemo(getStatusBarHeight, [])
  const [dashboard, setDashboard] = useState<HomeDashboard | null>(null)
  const [selectedWeek, setSelectedWeek] = useState<number | undefined>()
  const [loading, setLoading] = useState(false)
  const [milestoneBurst, setMilestoneBurst] = useState(false)

  const loadDashboard = useCallback(
    async (weekNumber?: number, silent = false) => {
      if (isGuest) {
        setDashboard(null)
        return
      }
      if (!silent) {
        setLoading(true)
      }
      try {
        let babyId = currentBaby?.id
        if (!babyId) {
          const babies = await listBabies()
          const first = babies[0]
          if (!first) {
            void Taro.reLaunch({ url: '/pages/baby/create/index' })
            return
          }
          babyId = first.id
          setCurrentBaby({ id: first.id, name: first.name })
        }

        const data = await getHomeDashboard({
          babyId,
          weekNumber,
        })
        setDashboard(data)
        setCurrentBaby({
          id: data.baby.id,
          name: data.baby.name,
          weekNumber: data.baby.weekNumber,
          dayInWeek: data.baby.dayInWeek,
          daysSinceBirth: data.baby.daysSinceBirth,
        })
        setSelectedWeek(weekNumber ?? data.baby.weekNumber)
      } finally {
        if (!silent) {
          setLoading(false)
        }
      }
    },
    [currentBaby?.id, isGuest, setCurrentBaby],
  )

  useDidShow(() => {
    void loadDashboard(selectedWeek, true)
  })

  usePullDownRefresh(() => {
    void loadDashboard(selectedWeek, true).finally(() => {
      Taro.stopPullDownRefresh()
    })
  })

  async function handleWeekClick(weekNumber: number, locked: boolean): Promise<void> {
    if (locked) {
      void Taro.showToast({
        title: '随着宝宝长大逐步解锁',
        icon: 'none',
      })
      return
    }
    setSelectedWeek(weekNumber)
    await loadDashboard(weekNumber)
  }

  async function handleMilestoneAchieve(): Promise<void> {
    if (!dashboard || dashboard.milestoneCard.achieved) {
      return
    }
    const result = await achieveMilestone(
      dashboard.baby.id,
      dashboard.milestoneCard.id,
    )
    if (result.achieved) {
      setDashboard({
        ...dashboard,
        milestoneCard: {
          ...dashboard.milestoneCard,
          achieved: true,
        },
        quote: {
          ...dashboard.quote,
          text: dashboard.milestoneCard.encouragement,
        },
      })
      setMilestoneBurst(true)
      setTimeout(() => setMilestoneBurst(false), 900)
    }
  }

  async function handleRefreshQuote(): Promise<void> {
    const quote = await refreshHomeQuote()
    setDashboard((prev) => (prev ? { ...prev, quote } : prev))
  }

  function navigateGrowth(): void {
    void Taro.switchTab({ url: '/pages/growth/index' })
  }

  function navigateGame(): void {
    void Taro.switchTab({ url: '/pages/early-edu/index' })
  }

  if (isGuest) {
    return (
      <View className={styles.page}>
        <View className={styles.guestBox}>
          <Text className={styles.guestTitle}>登录后同步宝宝周龄</Text>
          <Text className={styles.guestText}>
            创建宝宝档案后，就能看到专属首页内容啦。
          </Text>
          <View
            className={styles.guestButton}
            onClick={() => void Taro.reLaunch({ url: '/pages/welcome/index' })}
          >
            <Text>去登录</Text>
          </View>
        </View>
      </View>
    )
  }

  if (!dashboard) {
    return (
      <View className={styles.page}>
        <View className={styles.loadingBox}>
          <Text>{loading ? '正在加载首页...' : '首页准备中...'}</Text>
        </View>
      </View>
    )
  }

  return (
    <View className={styles.page}>
      <View
        className={styles.hero}
        style={{ paddingTop: `${statusBarHeight + 18}px` }}
        onClick={navigateGrowth}
      >
        <Image className={styles.heroBg} src={ASSETS.topBg} mode="aspectFill" />
        <View className={styles.heroContent}>
          <Text className={styles.babyStatus}>
            {dashboard.baby.name} · {dashboard.baby.ageLabel}
          </Text>
          <View className={styles.birthDays}>
            <Text>出生第{dashboard.baby.daysSinceBirth}天</Text>
            <Text className={styles.birthArrow}>›</Text>
          </View>
        </View>
      </View>

      <View className={styles.sheet}>
        <ScrollView
          className={styles.weekScroll}
          scrollX
          enhanced
          showScrollbar={false}
        >
          <View className={styles.weekList}>
            {dashboard.weekNav.map((week) => (
              <View
                key={week.weekNumber}
                className={[
                  styles.weekCard,
                  week.selected ? styles.weekCardActive : '',
                  week.locked ? styles.weekCardLocked : '',
                ].join(' ')}
                onClick={() => void handleWeekClick(week.weekNumber, week.locked)}
              >
                {week.completed ? <Text className={styles.weekCheck}>✓</Text> : null}
                <Text className={styles.weekTitle}>第{week.weekNumber}周</Text>
                <Text className={styles.weekRange}>{week.dateRange}</Text>
                <View className={styles.weekDots}>
                  {week.dots.map((dot, index) => (
                    <View key={`${week.weekNumber}-${index}`} className={dotClass(dot)} />
                  ))}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        <View className={styles.mainCard}>
          <Image className={styles.cardIcon} src={ASSETS.milestone} mode="aspectFit" />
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
            onClick={() => void handleMilestoneAchieve()}
          >
            <Text>{dashboard.milestoneCard.achieved ? '已记录 ✓' : '已发生！🎉'}</Text>
          </View>
        </View>

        <View className={styles.mainCard}>
          <Image className={styles.cardIcon} src={ASSETS.faq} mode="aspectFit" />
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
          <Image className={styles.cardIcon} src={ASSETS.game} mode="aspectFit" />
          <View className={styles.cardBody}>
            <Text className={styles.cardTitle}>本周的亲子时光：一起玩个游戏吧</Text>
            <Text className={styles.cardText}>{dashboard.gameCard.description}</Text>
          </View>
          <View className={styles.pillButton} onClick={navigateGame}>
            <Text>开始游戏</Text>
          </View>
        </View>

        <View className={styles.noteCard}>
          <View className={styles.todayTag}>
            <Text>今天</Text>
          </View>
          {dashboard.todayActions.slice(0, 3).map((action) => (
            <View key={action.id} className={styles.actionRow}>
              <Image
                className={styles.actionIcon}
                src={actionIcon(action.type)}
                mode="aspectFit"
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

        <View className={styles.reportButton}>
          <Image className={styles.reportIcon} src={ASSETS.share} mode="aspectFit" />
          <Text>生成今日育儿简报</Text>
        </View>

        <View className={styles.quoteCard}>
          <Image className={styles.quoteBg} src={ASSETS.quoteBg} mode="aspectFill" />
          <Text className={styles.quoteText}>{dashboard.quote.text}</Text>
          <View className={styles.quoteRefresh} onClick={() => void handleRefreshQuote()}>
            <Image className={styles.refreshIcon} src={ASSETS.refresh} mode="aspectFit" />
            <Text>换一句</Text>
          </View>
        </View>

        <Text className={styles.disclaimer}>
          本工具仅提供健康科普信息，不构成医疗建议或诊断。
        </Text>
      </View>
    </View>
  )
}