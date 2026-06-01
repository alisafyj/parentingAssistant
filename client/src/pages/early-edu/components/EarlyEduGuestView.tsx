/**
 * 早教页游客态：Tab 与登录模式一致，游戏库展示示例与半透明登录引导。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import Taro from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import { EarlyEduTabs } from './EarlyEduTabs'
import { MyPlanTab } from './my-plan/MyPlanTab'
import { WeeklyPlanTab } from './weekly-plan/WeeklyPlanTab'
import type { EarlyEduTabKey } from '../types'
import { GUEST_GAME_SAMPLES } from '../utils/guest-games'
import styles from '../index.module.scss'

function GuestLoginPrompt({ onLogin }: { onLogin: () => void }) {
  return (
    <View className={styles.eduGuestLoginOverlay}>
      <View className={styles.eduGuestLoginCard}>
        <View className={styles.eduGuestLoginIllustrationWrap}>
          <MediaImage
            className={styles.eduGuestLoginIllustration}
            src='/assets/guest/login_popup_family_illustration.png'
            mode='widthFix'
          />
        </View>
        <Text className={styles.eduGuestLoginText}>
          登录后获得分周龄精准推荐，开启亲子互动时光
        </Text>
        <View className={styles.eduGuestLoginButton} onClick={onLogin}>
          <Text className={styles.eduGuestLoginButtonIcon}>♙</Text>
          <Text>立即登录</Text>
        </View>
        <View className={styles.eduGuestSocialProof}>
          <View className={styles.eduGuestSocialAvatars}>
            <MediaImage
              className={styles.eduGuestSocialAvatar}
              src='/assets/guest/game_cover_grasping.png'
              mode='aspectFill'
            />
            <MediaImage
              className={`${styles.eduGuestSocialAvatar} ${styles.eduGuestSocialAvatarMid}`}
              src='/assets/guest/game_cover_sound.png'
              mode='aspectFill'
            />
            <MediaImage
              className={styles.eduGuestSocialAvatar}
              src='/assets/guest/game_cover_shape.png'
              mode='aspectFill'
            />
          </View>
          <Text className={styles.eduGuestSocialText}>已有 10w+ 家庭在这里快乐成长</Text>
        </View>
      </View>
    </View>
  )
}

export function EarlyEduGuestView() {
  const [activeTab, setActiveTab] = useState<EarlyEduTabKey>('library')

  const guestStatusBarPadding = useMemo(() => {
    try {
      const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
      return `${height + 18}px`
    } catch {
      return '92rpx'
    }
  }, [])

  const goLogin = useCallback(() => {
    void Taro.reLaunch({ url: '/pages/welcome/index' })
  }, [])

  const handleGameClick = useCallback(() => {
    goLogin()
  }, [goLogin])

  return (
    <View className={styles.eduGuestPage}>
      <View className={styles.eduGuestHeader} style={{ paddingTop: guestStatusBarPadding }}>
        <View>
          <Text className={styles.eduGuestTitle}>亲子陪伴</Text>
          <Text className={styles.eduGuestSub}>寓教于乐 · 快乐成长</Text>
        </View>
        <View className={styles.eduGuestStatusPill} onClick={goLogin}>
          <MediaImage
            className={styles.eduGuestStatusAvatar}
            src='/assets/guest/game_guest_avatar_purple.png'
            mode='aspectFit'
          />
          <View className={styles.eduGuestStatusText}>
            <Text>未登录</Text>
            <Text className={styles.eduGuestStatusHint}>游客模式</Text>
          </View>
          <Text className={styles.eduGuestStatusArrow}>›</Text>
        </View>
      </View>

      <View className={styles.eduGuestSheet}>
        <EarlyEduTabs activeTab={activeTab} onTabChange={setActiveTab} />

        <View className={styles.eduGuestBody}>
          <ScrollView className={styles.eduGuestScroll} scrollY enhanced showScrollbar={false}>
            <View className={styles.eduGuestTabContent}>
              {activeTab === 'weekly' ? (
                <WeeklyPlanTab
                  weeklyPlan={null}
                  isGuest
                  onRequireLogin={goLogin}
                  onOpenPlan={() => undefined}
                  onJoinPlan={async () => undefined}
                  onLeavePlan={async () => undefined}
                  onInteractPlan={() => undefined}
                />
              ) : null}
              {activeTab === 'library' ? (
                <View className={styles.eduGuestGrid}>
                  {GUEST_GAME_SAMPLES.map((game) => (
                    <View
                      key={game.id}
                      className={styles.eduGuestGameCard}
                      onClick={handleGameClick}
                    >
                      <MediaImage
                        className={styles.eduGuestGameCover}
                        src={game.coverImage}
                        mode='aspectFill'
                      />
                      <View className={styles.eduGuestGameMeta}>
                        <Text className={styles.eduGuestGameTitle}>{game.title}</Text>
                        <Text className={styles.eduGuestGameFocus}>{game.focus}</Text>
                      </View>
                      <View className={styles.eduGuestGameAge}>
                        <Text>{game.ageLabel}</Text>
                      </View>
                      <View className={styles.eduGuestGameBadge}>
                        <MediaImage
                          className={styles.eduGuestGameBadgeIcon}
                          src='/assets/guest/game_nav_library_red.png'
                          mode='aspectFit'
                        />
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
              {activeTab === 'mine' ? (
                <MyPlanTab
                  items={[]}
                  calendarDays={[]}
                  isGuest
                  onRequireLogin={goLogin}
                  onSelectDate={() => undefined}
                  onGoWeekly={() => setActiveTab('weekly')}
                  onOpenPlan={() => undefined}
                  onLeavePlan={async () => undefined}
                  onInteractPlan={() => undefined}
                />
              ) : null}
            </View>
          </ScrollView>

          <GuestLoginPrompt onLogin={goLogin} />
        </View>
      </View>

      <Text className={styles.eduGuestDisclaimer}>
        本工具仅提供健康科普信息，不构成医疗建议或诊断。
      </Text>
    </View>
  )
}
