/**
 * 成长页入口：容器组件，业务逻辑在 useGrowthPage，UI 拆至 components/
 */
import { ScrollView, Text, View } from "@tarojs/components";
import { MediaImage } from "../../components/base/MediaImage";
import Taro from "@tarojs/taro";
import { useCallback } from "react";
import { BabyStatusBar } from "../../components/BabyStatusBar";
import { useAppContext } from "../../context/AppContext";
import {
  CUSTOM_TAB_BAR_INDEX,
  useCustomTabBarSelected,
} from "../../utils/custom-tab-bar";
import { FONT_SCALE_CLASS_MAP } from "../../utils/font-scale";
import { FeedingTab } from "./components/FeedingTab";
import { GrowthMetricTab } from "./components/GrowthMetricTab";
import { GrowthRecordModal } from "./components/GrowthRecordModal";
import { PrenatalFetalGrowthPanel } from "./components/PrenatalFetalGrowthPanel";
import { PrenatalGrowthPanel } from "./components/PrenatalGrowthPanel";
import { SleepTab } from "./components/SleepTab";
import { SleepTimerOverlay } from "./components/SleepTimerOverlay";
import { HealthScheduleContent } from "../health/vaccine-schedule/components/HealthScheduleContent";
import { GROWTH_TAB_LIST, PRENATAL_GROWTH_TAB_LIST } from "./constants";
import { useGrowthPage } from "./hooks/use-growth-page";
import styles from "./index.module.scss";

export default function GrowthPage() {
  const page = useGrowthPage();
  const { fontScale, isGuest } = useAppContext();
  useCustomTabBarSelected(CUSTOM_TAB_BAR_INDEX.growth);
  const handleOpenSolidFood = useCallback(() => {
    if (isGuest) {
      void Taro.showModal({
        title: '登录后查看辅食计划',
        content: '登录后可生成宝宝专属排敏计划，并同步记录已吃辅食。',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            void Taro.reLaunch({ url: '/pages/welcome/index' });
          }
        },
      });
      return;
    }
    void Taro.navigateTo({ url: '/pages/growth/solid-food/index' });
  }, [isGuest]);
  const handleOpenMilestones = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/growth/milestones/index' });
  }, []);
  const handleOpenVaccineScheduleFull = useCallback(() => {
    const id = page.currentDashboard?.baby.id;
    if (!id) {
      return;
    }
    void Taro.navigateTo({
      url: `/pages/health/vaccine-schedule/index?babyId=${id}`,
    });
  }, [page.currentDashboard?.baby.id]);
  const handleOpenSleepPattern = useCallback(() => {
    if (isGuest) {
      void Taro.navigateTo({ url: '/pages/growth/sleep-pattern/index' });
      return;
    }
    const id = page.currentDashboard?.baby.id;
    if (!id) {
      return;
    }
    void Taro.navigateTo({
      url: `/pages/growth/sleep-pattern/index?babyId=${id}`,
    });
  }, [isGuest, page.currentDashboard?.baby.id]);
  const themeClass =
    styles[`theme${page.activeTab[0].toUpperCase()}${page.activeTab.slice(1)}`];

  if (!page.currentDashboard) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.loadingBox}>
          {page.loading ? (
            <Text>正在加载成长数据...</Text>
          ) : page.loadError ? (
            <>
              <Text>成长数据加载失败</Text>
              <Text className={styles.loadingHint}>{page.loadError}</Text>
              <View
                className={styles.loadingRetry}
                onClick={() => void page.reloadDashboard()}
              >
                <Text>点击重试</Text>
              </View>
            </>
          ) : (
            <Text>正在前往创建宝宝...</Text>
          )}
        </View>
      </View>
    );
  }

  const view = page.currentDashboard;

  return (
    <View
      className={`${styles.page} ${themeClass} ${FONT_SCALE_CLASS_MAP[fontScale]}`}
    >
      <View className={styles.heroWrap}>
        <MediaImage
          className={styles.tabHeroBg}
          src={page.headerBg}
          mode='aspectFill'
        />
        <BabyStatusBar
          name={view.baby.name}
          ageLabel={view.baby.ageLabel}
          daysSinceBirth={view.baby.daysSinceBirth}
          gender={view.baby.gender}
          profileMode={view.mode === 'prenatal' ? 'due' : 'born'}
          backgroundSrc={page.headerBg}
          onBirthDaysClick={() => {
            void Taro.navigateTo({
              url: `/pages/mine/baby-edit/index?babyId=${view.baby.id}`,
            });
          }}
        />
      </View>

      <View className={styles.sheet}>
        <View className={styles.tabs}>
          {(view.mode === 'prenatal'
            ? PRENATAL_GROWTH_TAB_LIST
            : GROWTH_TAB_LIST
          ).map((tab) => (
            <View
              key={tab.key}
              className={`${styles.tabItem} ${
                view.mode === 'prenatal'
                  ? page.prenatalTab === tab.key
                    ? styles.tabItemActive
                    : ''
                  : page.activeTab === tab.key
                    ? styles.tabItemActive
                    : ''
              }`}
              onClick={() => {
                if (view.mode === 'prenatal') {
                  page.setPrenatalTab(tab.key as typeof page.prenatalTab)
                } else {
                  page.setActiveTab(tab.key as typeof page.activeTab)
                }
              }}
            >
              <Text>{tab.label}</Text>
            </View>
          ))}
        </View>

        {page.offlineCount > 0 ? (
          <View
            className={styles.offlineTip}
            onClick={() => void page.syncOfflineQueue()}
          >
            <Text>{page.offlineCount} 条记录待同步，点击重试</Text>
          </View>
        ) : null}

        <ScrollView
          className={styles.contentScroll}
          scrollY
          enhanced
          showScrollbar={false}
        >
          <View className={styles.scrollBody}>
          {view.mode === 'prenatal' &&
          page.prenatalTab === 'fetal' &&
          view.prenatalGrowth ? (
            <PrenatalFetalGrowthPanel
              babyId={view.baby.id}
              growth={view.prenatalGrowth}
            />
          ) : null}
          {view.mode === 'prenatal' &&
          page.prenatalTab === 'preview' &&
          view.prenatalConcerns ? (
            <PrenatalGrowthPanel
              activeTab="feeding"
              babyId={view.baby.id}
              concerns={view.prenatalConcerns}
              showAllConcerns
            />
          ) : null}
          {view.mode !== 'prenatal' && page.activeTab === "feeding" ? (
            <FeedingTab
              summary={view.feeding}
              onRecordFeeding={() => page.openModal('feeding', { feedingMode: 'now' })}
              onBackfillFeeding={() => page.openModal('feeding', { feedingMode: 'backfill' })}
              onOpenSolidFood={handleOpenSolidFood}
            />
          ) : null}
          {view.mode !== 'prenatal' && page.activeTab === "sleep" ? (
            <SleepTab
              summary={view.sleep}
              onStartSleep={page.handleStartSleep}
              onHistorySleep={() => page.openModal("sleep")}
              onOpenSleepPattern={handleOpenSleepPattern}
            />
          ) : null}
          {view.mode !== 'prenatal' && page.activeTab === "growth" ? (
            <GrowthMetricTab
              growth={view.growth}
              activeMetric={page.activeMetric}
              chartData={page.chartData}
              chartObscured={page.modal !== null}
              onMetricChange={page.setActiveMetric}
              onAddRecord={() => page.openModal("growth")}
              onOpenMilestones={handleOpenMilestones}
            />
          ) : null}
          {view.mode !== 'prenatal' && page.activeTab === 'vaccine' ? (
            <View className={styles.vaccinePanel}>
              <View
                className={styles.vaccineFullLink}
                onClick={handleOpenVaccineScheduleFull}
              >
                <Text>全屏查看健康日程 ›</Text>
              </View>
              <HealthScheduleContent
                babyId={view.baby.id}
                showHint={false}
                embedded
              />
            </View>
          ) : null}
          </View>
        </ScrollView>

        {isGuest ? (
          <View className={styles.guestLoginOverlay}>
            <View className={styles.guestLoginCard}>
              <View className={styles.guestLoginIllustrationWrap}>
                <MediaImage
                  className={styles.guestLoginIllustration}
                  src='/assets/guest/login_popup_family_illustration.png'
                  mode='widthFix'
                />
              </View>
              <Text className={styles.guestLoginTitle}>
                登录后记录宝宝成长数据
              </Text>
              <Text className={styles.guestLoginText}>
                同步喂养、睡眠与生长曲线，获得更贴合宝宝阶段的记录体验
              </Text>
              <View
                className={styles.guestLoginButton}
                onClick={() =>
                  void Taro.reLaunch({ url: "/pages/welcome/index" })
                }
              >
                <Text className={styles.eduGuestLoginButtonIcon}>♙</Text>
                <Text>立即登录</Text>
              </View>
            </View>
          </View>
        ) : null}
      </View>

      {page.modal ? (
        <GrowthRecordModal
          modal={page.modal}
          feedingModalMode={page.feedingModalMode}
          feedingForm={page.feedingForm}
          sleepForm={page.sleepForm}
          growthForm={page.growthForm}
          babyId={page.currentDashboard?.baby.id}
          isGuest={isGuest}
          onClose={() => page.setModal(null)}
          onFeedingFormChange={(patch) =>
            page.setFeedingForm((prev) => ({ ...prev, ...patch }))
          }
          onSleepFormChange={(patch) =>
            page.setSleepForm((prev) => ({ ...prev, ...patch }))
          }
          onGrowthFormChange={(patch) =>
            page.setGrowthForm((prev) => ({ ...prev, ...patch }))
          }
          onSubmitFeeding={page.handleSubmitFeeding}
          onSubmitSleep={page.handleSubmitSleep}
          onSubmitGrowth={page.handleSubmitGrowth}
        />
      ) : null}

      {page.sleepTimerStart ? (
        <SleepTimerOverlay
          sleepTimerStart={page.sleepTimerStart}
          timerNow={page.timerNow}
          onWakeUp={page.handleWakeUp}
          onCancel={() => page.setSleepTimerStart(null)}
        />
      ) : null}
    </View>
  );
}
