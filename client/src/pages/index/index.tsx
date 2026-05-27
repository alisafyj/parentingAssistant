/**
 * 首页入口：容器组件，逻辑在 useHomePage，UI 在 components/
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { BabyStatusBar } from '../../components/BabyStatusBar'
import { HomeContentCards } from './components/HomeContentCards'
import { DailyBriefingSheet } from './components/DailyBriefingSheet'
import { HomeGuestView } from './components/HomeGuestView'
import { WeekNavStrip } from './components/WeekNavStrip'
import { useAppContext } from '../../context/AppContext'
import {
  CUSTOM_TAB_BAR_INDEX,
  useCustomTabBarSelected,
} from '../../utils/custom-tab-bar'
import { FONT_SCALE_CLASS_MAP } from '../../utils/font-scale'
import { useHomePage } from './hooks/use-home-page'
import styles from './index.module.scss'

export default function Index() {
  const page = useHomePage()
  const { fontScale } = useAppContext()
  useCustomTabBarSelected(CUSTOM_TAB_BAR_INDEX.home)

  if (page.isGuest) {
    return <HomeGuestView />
  }

  if (!page.dashboard) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.loadingBox}>
          <Text>{page.loading ? '正在加载首页...' : '首页准备中...'}</Text>
        </View>
      </View>
    )
  }

  const dashboard = page.dashboard

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.headerWrap}>
        <BabyStatusBar
          name={dashboard.baby.name}
          ageLabel={dashboard.baby.ageLabel}
          daysSinceBirth={dashboard.baby.daysSinceBirth}
          gender={dashboard.baby.gender}
          onBirthDaysClick={page.navigateBabyEdit}
        />
      </View>

      <View className={styles.sheet}>
        <View className={styles.sheetHeader}>
          <WeekNavStrip
            weekNav={dashboard.weekNav}
            onWeekClick={(weekNumber, locked) => {
              void page.handleWeekClick(weekNumber, locked)
            }}
          />
        </View>

        <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.tabContent}>
            <HomeContentCards
              dashboard={dashboard}
              milestoneBurst={page.milestoneBurst}
              onMilestoneAchieve={() => void page.handleMilestoneAchieve()}
              onMilestoneCardClick={page.handleMilestoneCardClick}
              onFaqActionClick={page.handleFaqActionClick}
              onTodayActionClick={page.handleTodayActionClick}
              onNavigateGame={page.navigateGame}
              onRefreshQuote={() => void page.handleRefreshQuote()}
              onOpenBriefing={page.handleOpenBriefing}
            />
          </View>
        </ScrollView>
      </View>

      {page.briefingVisible ? (
        <DailyBriefingSheet dashboard={dashboard} onClose={page.handleCloseBriefing} />
      ) : null}
    </View>
  )
}
