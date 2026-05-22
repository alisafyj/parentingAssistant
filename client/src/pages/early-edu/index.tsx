/**
 * 早教页入口：三 Tab 容器，具体 UI 拆分到 components。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useMemo } from 'react'
import type { PlanItemView } from '../../api/education'
import { BabyStatusBar } from '../../components/business/baby-status-bar'
import { useAppContext } from '../../context/AppContext'
import {
  CUSTOM_TAB_BAR_INDEX,
  useCustomTabBarSelected,
} from '../../utils/custom-tab-bar'
import { FONT_SCALE_CLASS_MAP } from '../../utils/font-scale'
import { EarlyEduTabs } from './components/EarlyEduTabs'
import { GameLibraryTab } from './components/game-library/GameLibraryTab'
import { MyPlanTab } from './components/my-plan/MyPlanTab'
import { GameDetailSheet } from './components/shared/GameDetailSheet'
import { PlayedFeedbackModal } from './components/shared/PlayedFeedbackModal'
import { WeeklyPlanTab } from './components/weekly-plan/WeeklyPlanTab'
import { useEarlyEduPage } from './hooks/use-early-edu-page'
import styles from './index.module.scss'

export default function EarlyEduPage() {
  const page = useEarlyEduPage()
  const { fontScale } = useAppContext()
  useCustomTabBarSelected(CUSTOM_TAB_BAR_INDEX.earlyEdu)

  const handleOpenPlan = useCallback(
    (plan: PlanItemView) => {
      if (plan.gameId) {
        void page.openDetail(plan.gameId)
      }
    },
    [page],
  )

  const handleGoWeekly = useCallback(() => {
    page.setActiveTab('weekly')
  }, [page])

  const baby = page.weeklyPlan?.baby
  const guestStatusBarPadding = useMemo(() => {
    try {
      const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
      return `${height + 18}px`
    } catch {
      return '92rpx'
    }
  }, [])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      {baby ? (
        <View className={styles.headerWrap}>
          <BabyStatusBar
            name={baby.name}
            ageLabel={baby.ageLabel}
            daysSinceBirth={baby.daysSinceBirth}
            gender={baby.gender}
          />
        </View>
      ) : (
        <View className={styles.guestHeader} style={{ paddingTop: guestStatusBarPadding }}>
          <Text className={styles.guestHeaderTitle}>早教游戏</Text>
          <Text className={styles.guestHeaderSub}>科学游戏 · 快乐成长</Text>
        </View>
      )}

      <View className={styles.sheet}>
        <EarlyEduTabs activeTab={page.activeTab} onTabChange={page.setActiveTab} />
        <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.tabContent}>
            {page.activeTab === 'weekly' ? (
              <WeeklyPlanTab
                weeklyPlan={page.weeklyPlan}
                isGuest={page.isGuest}
                onRequireLogin={page.requireLogin}
                onOpenPlan={handleOpenPlan}
                onJoinPlan={page.joinPlan}
                onLeavePlan={page.leavePlan}
                onInteractPlan={page.openFeedback}
              />
            ) : null}
            {page.activeTab === 'library' ? (
              <GameLibraryTab
                games={page.libraryGames}
                selectedAgeKey={page.selectedAgeKey}
                selectedModule={page.selectedModule}
                keyword={page.keyword}
                onAgeChange={page.setSelectedAgeKey}
                onModuleChange={page.setSelectedModule}
                onKeywordChange={page.setKeyword}
                onOpenGame={(gameId) => void page.openDetail(gameId)}
              />
            ) : null}
            {page.activeTab === 'mine' ? (
              <MyPlanTab
                items={page.myPlanItems}
                calendarDays={page.myPlanCalendarDays}
                isGuest={page.isGuest}
                onRequireLogin={page.requireLogin}
                onSelectDate={page.selectMyPlanDate}
                onGoWeekly={handleGoWeekly}
                onOpenPlan={handleOpenPlan}
                onLeavePlan={page.leavePlan}
                onInteractPlan={page.openFeedback}
              />
            ) : null}
          </View>
        </ScrollView>
      </View>

      {page.detail ? (
        <GameDetailSheet detail={page.detail} onClose={page.closeDetail} />
      ) : null}
      {page.feedbackPlan ? (
        <PlayedFeedbackModal
          plan={page.feedbackPlan}
          onClose={page.closeFeedback}
          onSubmit={page.submitFeedback}
        />
      ) : null}
    </View>
  )
}
