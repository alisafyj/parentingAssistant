/**
 * 早教页入口：游客态与登录态分流，登录态三 Tab 容器。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useMemo } from 'react'
import type { PlanItemView } from '../../api/education'
import { BabyStatusBar } from '../../components/BabyStatusBar'
import { MediaImage } from '../../components/base/MediaImage'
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
import { EARLY_EDU_HEADER_BG } from './constants'
import { useEarlyEduPage } from './hooks/use-early-edu-page'
import { resolveEarlyEduStatusBarBaby } from './utils/resolve-status-bar-baby'
import styles from './index.module.scss'

function EarlyEduLoggedInPage() {
  const page = useEarlyEduPage()
  const { fontScale, currentBaby } = useAppContext()

  const statusBarBaby = useMemo(
    () => resolveEarlyEduStatusBarBaby(page.weeklyPlan, currentBaby),
    [page.weeklyPlan, currentBaby],
  )

  const handleNavigateHospitalBag = useCallback(() => {
    const babyId = statusBarBaby?.id
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/prenatal/hospital-bag/index?babyId=${babyId}`,
    })
  }, [statusBarBaby?.id])

  const handleNavigateBabyEdit = useCallback(() => {
    const babyId = statusBarBaby?.id
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/mine/baby-edit/index?babyId=${babyId}`,
    })
  }, [statusBarBaby?.id])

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

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      {statusBarBaby ? (
        <View className={styles.heroWrap}>
          <MediaImage
            className={styles.tabHeroBg}
            src={EARLY_EDU_HEADER_BG}
            mode='aspectFill'
          />
          <BabyStatusBar
            name={statusBarBaby.name}
            ageLabel={statusBarBaby.ageLabel}
            daysSinceBirth={statusBarBaby.daysSinceBirth}
            gender={statusBarBaby.gender}
            profileMode={page.profileMode}
            backgroundSrc={EARLY_EDU_HEADER_BG}
            statusActionLabel={
              page.profileMode === 'due' ? '待产包 ›' : undefined
            }
            onStatusActionClick={
              page.profileMode === 'due' ? handleNavigateHospitalBag : undefined
            }
            onBirthDaysClick={handleNavigateBabyEdit}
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
            <View
              className={`${styles.tabPane} ${
                page.activeTab !== 'weekly' ? styles.tabPaneHidden : ''
              }`}
            >
              <WeeklyPlanTab
                weeklyPlan={page.weeklyPlan}
                profileMode={page.profileMode}
                loading={page.loading}
                isGuest={false}
                onRequireLogin={page.requireLogin}
                onBrowseLibrary={() => page.setActiveTab('library')}
                onOpenPlan={handleOpenPlan}
                onJoinPlan={page.joinPlan}
                onLeavePlan={page.leavePlan}
                onInteractPlan={page.openFeedback}
              />
            </View>
            <View
              className={`${styles.tabPane} ${
                page.activeTab !== 'library' ? styles.tabPaneHidden : ''
              }`}
            >
              <GameLibraryTab
                favorites={page.gameFavorites}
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
                onToggleBookmark={page.handleLibraryToggleBookmark}
                onToggleFavoriteSnapshot={page.handleFavoriteSnapshotToggle}
              />
            </View>
            {page.activeTab === 'mine' && page.profileMode !== 'due' ? (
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
            <Text className={styles.legalNote}>
              本工具仅提供健康科普信息，不构成医疗建议或诊断。
            </Text>
          </View>
        </ScrollView>
      </View>

      {page.detail ? (
        <GameDetailSheet
          detail={page.detail}
          plan={page.detailPlan}
          previewMode={page.profileMode === 'due'}
          isBookmarked={page.detail.isBookmarked}
          onClose={page.closeDetail}
          onToggleBookmark={page.toggleDetailBookmark}
          onJoinPlan={
            page.profileMode === 'due' ? undefined : (plan) => void page.joinPlan(plan)
          }
          onLeavePlan={
            page.profileMode === 'due' ? undefined : (plan) => void page.leavePlan(plan)
          }
          onPlayed={
            page.profileMode === 'due'
              ? undefined
              : (plan) => {
                  page.closeDetail()
                  page.openFeedback(plan)
                }
          }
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
