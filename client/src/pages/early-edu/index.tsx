/**
 * 早教页入口：游客态与登录态分流，登录态三 Tab 容器。
 */
import { ScrollView, View } from '@tarojs/components'
import { useCallback } from 'react'
import type { PlanItemView } from '../../api/education'
import { BabyStatusBar } from '../../components/business/baby-status-bar'
import { useAppContext } from '../../context/AppContext'
import {
  CUSTOM_TAB_BAR_INDEX,
  useCustomTabBarSelected,
} from '../../utils/custom-tab-bar'
import { FONT_SCALE_CLASS_MAP } from '../../utils/font-scale'
import { EarlyEduGuestView } from './components/EarlyEduGuestView'
import { EarlyEduTabs } from './components/EarlyEduTabs'
import { GameLibraryTab } from './components/game-library/GameLibraryTab'
import { MyPlanTab } from './components/my-plan/MyPlanTab'
import { GameDetailSheet } from './components/shared/GameDetailSheet'
import { PlayedFeedbackModal } from './components/shared/PlayedFeedbackModal'
import { WeeklyPlanTab } from './components/weekly-plan/WeeklyPlanTab'
import { useEarlyEduPage } from './hooks/use-early-edu-page'
import styles from './index.module.scss'

function EarlyEduLoggedInPage() {
  const page = useEarlyEduPage()
  const { fontScale } = useAppContext()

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

  const handleViewDetailFromInteract = useCallback(
    (gameId: string) => {
      page.closeFeedback()
      void page.openDetail(gameId)
    },
    [page],
  )

  const baby = page.weeklyPlan?.baby

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      {baby ? (
        <View className={styles.headerWrap}>
          <BabyStatusBar
            name={baby.name}
            ageLabel={baby.ageLabel}
            daysSinceBirth={baby.daysSinceBirth}
            gender={baby.gender}
            profileMode={page.profileMode}
          />
        </View>
      ) : null}

      <View className={styles.sheet}>
        <EarlyEduTabs
          profileMode={page.profileMode}
          activeTab={page.activeTab}
          onTabChange={page.setActiveTab}
        />
        <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.tabContent}>
            {page.activeTab === 'weekly' ? (
              <WeeklyPlanTab
                weeklyPlan={page.weeklyPlan}
                isGuest={false}
                onRequireLogin={page.requireLogin}
                onBrowseLibrary={() => page.setActiveTab('library')}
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
                previewMode={page.profileMode === 'due'}
                previewNotice={page.libraryPreviewNotice}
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
                isGuest={false}
                profileMode={page.profileMode}
                dueEmpty={page.myPlanDueEmpty}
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
        <GameDetailSheet
          detail={page.detail}
          previewMode={page.profileMode === 'due'}
          onClose={page.closeDetail}
        />
      ) : null}
      {page.feedbackPlan ? (
        <PlayedFeedbackModal
          plan={page.feedbackPlan}
          onClose={page.closeFeedback}
          onSubmit={page.submitFeedback}
          onViewDetail={handleViewDetailFromInteract}
        />
      ) : null}
    </View>
  )
}

export default function EarlyEduPage() {
  const { isGuest, fontScale } = useAppContext()
  useCustomTabBarSelected(CUSTOM_TAB_BAR_INDEX.earlyEdu)

  if (isGuest) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <EarlyEduGuestView />
      </View>
    )
  }

  return <EarlyEduLoggedInPage />
}
