/**
 * 我的页：控制中心与数据档案馆。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { MediaImage } from '../../components/base/MediaImage'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { deleteAccountRemote } from '../../api/auth'
import { listBabies, type BabyListItem } from '../../api/baby'
import {
  getHealthScheduleSummary,
  type HealthScheduleSummaryView,
} from '../../api/health-schedule'
import { formatReportPeriod, getLatestWeeklyReport, type ReportSummaryView } from '../../api/report'
import { useAppContext } from '../../context/AppContext'
import {
  CUSTOM_TAB_BAR_INDEX,
  useCustomTabBarSelected,
} from '../../utils/custom-tab-bar'
import { MAX_BABY_COUNT } from '../../constants/baby'
import {
  isDueProfileBaby,
  mergeListBabyToCurrentState,
} from '../../utils/baby-profile-mode'
import {
  consumeBabyProfileChanged,
  emitBabyProfileChanged,
} from '../../utils/baby-profile-changed'
import { FONT_SCALE_CLASS_MAP, type AppFontScale } from '../../utils/font-scale'
import { navigateToDisclaimer } from '../../utils/legal-page-nav'
import { setEarlyEduTabIntent } from '../../utils/tab-navigation-intent'
import styles from './index.module.scss'

const DEFAULT_AVATAR = '/assets/mine/profile_gender_female.png'

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 24}px`
  } catch {
    return '92rpx'
  }
}

function formatBabyAge(baby?: BabyListItem | null): string {
  if (!baby) {
    return '还没有宝宝档案'
  }
  if (baby.birthDate) {
    const days = Math.max(
      0,
      Math.floor(
        (Date.now() - new Date(`${baby.birthDate}T00:00:00`).getTime()) /
          (24 * 60 * 60 * 1000),
      ),
    )
    const month = Math.floor(days / 30)
    const week = Math.floor((days % 30) / 7)
    return `${month}个月第${week + 1}周`
  }
  if (baby.expectedDate) {
    return '预产期宝宝'
  }
  return '宝宝档案'
}

function formatBirthText(baby?: BabyListItem | null): string {
  if (!baby?.birthDate) {
    return baby?.expectedDate ? `预产期 ${baby.expectedDate}` : '完善日期后显示'
  }
  const days = Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(`${baby.birthDate}T00:00:00`).getTime()) /
        (24 * 60 * 60 * 1000),
    ),
  )
  return `出生第${days + 1}天`
}

interface MenuRowProps {
  icon: string
  title: string
  danger?: boolean
  extra?: string
  onClick?: () => void
}

function MenuRow({ icon, title, danger = false, extra, onClick }: MenuRowProps) {
  return (
    <View className={styles.menuRow} onClick={onClick}>
      <MediaImage className={styles.menuIcon} src={icon} mode='aspectFit' />
      <Text className={`${styles.menuTitle} ${danger ? styles.menuTitleDanger : ''}`}>{title}</Text>
      {extra ? <Text className={styles.menuExtra}>{extra}</Text> : null}
      {!danger ? <Text className={styles.chevron}>›</Text> : null}
    </View>
  )
}

export default function MinePage() {
  const {
    currentBaby,
    fontScale,
    isGuest,
    logout,
    setCurrentBaby,
    setFontScale,
  } = useAppContext()
  useCustomTabBarSelected(CUSTOM_TAB_BAR_INDEX.mine)
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const [babies, setBabies] = useState<BabyListItem[]>([])
  const [latestReport, setLatestReport] = useState<ReportSummaryView | null>(null)
  const [scheduleSummary, setScheduleSummary] =
    useState<HealthScheduleSummaryView | null>(null)
  const activeBaby = useMemo(
    () => babies.find((baby) => baby.id === currentBaby?.id) ?? babies[0] ?? null,
    [babies, currentBaby?.id],
  )

  const canAddBaby = babies.length < MAX_BABY_COUNT
  const activeBabyIsDue = isDueProfileBaby(activeBaby)

  const loadBabies = useCallback(async () => {
    if (isGuest) {
      setBabies([])
      return
    }
    const data = await listBabies()
    setBabies(data)
    const matched = currentBaby?.id
      ? data.find((baby) => baby.id === currentBaby.id)
      : undefined
    const nextBaby = matched ?? data[0]
    if (nextBaby) {
      setCurrentBaby(mergeListBabyToCurrentState(nextBaby, currentBaby))
    }
  }, [currentBaby, isGuest, setCurrentBaby])

  useDidShow(() => {
    if (consumeBabyProfileChanged()) {
      void loadBabies()
      return
    }
    void loadBabies()
  })

  useEffect(() => {
    async function loadReport() {
      if (!activeBaby?.id || isGuest) {
        setLatestReport(null)
        return
      }
      try {
        const report = await getLatestWeeklyReport(activeBaby.id)
        setLatestReport(report)
      } catch {
        setLatestReport(null)
      }
    }
    void loadReport()
  }, [activeBaby?.id, isGuest])

  useEffect(() => {
    async function loadScheduleSummary() {
      if (!activeBaby?.id || isGuest || activeBabyIsDue || !activeBaby.birthDate) {
        setScheduleSummary(null)
        return
      }
      try {
        const summary = await getHealthScheduleSummary(activeBaby.id)
        setScheduleSummary(summary)
      } catch {
        setScheduleSummary(null)
      }
    }
    void loadScheduleSummary()
  }, [activeBaby?.id, activeBaby?.birthDate, activeBabyIsDue, isGuest])

  const scheduleMenuExtra = useMemo(() => {
    if (activeBabyIsDue) {
      return '出生后自动生成'
    }
    if (!activeBaby?.birthDate) {
      return '登记出生日期后生成计划'
    }
    if (!scheduleSummary?.nextItem) {
      return `已完成 ${scheduleSummary?.completedCount ?? 0}/${scheduleSummary?.totalCount ?? 0}`
    }
    const dose = scheduleSummary.nextItem.doseLabel
      ? ` ${scheduleSummary.nextItem.doseLabel}`
      : ''
    const countdown = scheduleSummary.nextCountdownText
      ? ` · ${scheduleSummary.nextCountdownText}`
      : ''
    return `下一针：${scheduleSummary.nextItem.title}${dose}${countdown}`
  }, [activeBaby?.birthDate, activeBabyIsDue, scheduleSummary])

  const openReportDetail = useCallback(() => {
    if (!activeBaby?.id || !latestReport?.id) {
      void Taro.showToast({ title: '暂无周报，每周一自动生成', icon: 'none' })
      return
    }
    void Taro.navigateTo({
      url: `/pages/mine/reports/detail/index?babyId=${activeBaby.id}&reportId=${latestReport.id}`,
    })
  }, [activeBaby?.id, latestReport?.id])

  const openBirthTransition = useCallback(() => {
    if (!activeBaby?.id) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/prenatal/birth-transition/index?babyId=${activeBaby.id}`,
    })
  }, [activeBaby?.id])

  const openPrenatalFavorites = useCallback(() => {
    setEarlyEduTabIntent({ tab: 'weekly' })
    void Taro.switchTab({ url: '/pages/early-edu/index' })
  }, [])

  const selectBaby = useCallback(
    (baby: BabyListItem) => {
      const next = mergeListBabyToCurrentState(baby, currentBaby)
      setCurrentBaby(next)
      emitBabyProfileChanged({
        babyId: baby.id,
        profileMode: next.profileMode ?? 'born',
      })
    },
    [currentBaby, setCurrentBaby],
  )

  const openBabyCreate = useCallback(() => {
    if (babies.length >= MAX_BABY_COUNT) {
      void Taro.showToast({ title: `最多添加 ${MAX_BABY_COUNT} 个宝宝`, icon: 'none' })
      return
    }
    void Taro.navigateTo({ url: '/pages/baby/create/index' })
  }, [babies.length])

  const openVaccineSchedule = useCallback(() => {
    if (activeBabyIsDue) {
      openBirthTransition()
      return
    }
    if (!activeBaby?.id) {
      openBabyCreate()
      return
    }
    void Taro.navigateTo({
      url: `/pages/health/vaccine-schedule/index?babyId=${activeBaby.id}`,
    })
  }, [activeBaby?.id, activeBabyIsDue, openBirthTransition, openBabyCreate])

  const openBabyEdit = useCallback(() => {
    if (!activeBaby) {
      openBabyCreate()
      return
    }
    void Taro.navigateTo({ url: `/pages/mine/baby-edit/index?babyId=${activeBaby.id}` })
  }, [activeBaby, openBabyCreate])

  const openBabyPicker = useCallback(() => {
    if (babies.length <= 1) {
      return
    }
    void Taro.showActionSheet({
      itemList: babies.map((baby) => baby.name),
      success: (result) => {
        const baby = babies[result.tapIndex]
        if (baby) {
          selectBaby(baby)
        }
      },
    })
  }, [babies, selectBaby])

  const setFont = useCallback(
    (scale: AppFontScale) => {
      setFontScale(scale)
      void Taro.showToast({ title: '字号已更新', icon: 'none' })
    },
    [setFontScale],
  )

  const handleDeleteAccount = useCallback(async () => {
    const first = await Taro.showModal({
      title: '注销账户',
      content: '注销后将删除账号、宝宝档案、记录和 AI 历史，且不可恢复。',
      confirmText: '继续注销',
      confirmColor: '#e45a69',
    })
    if (!first.confirm) {
      return
    }
    const second = await Taro.showModal({
      title: '再次确认',
      content: '请确认你已经导出需要保留的数据。确认后将立即注销。',
      confirmText: '确认注销',
      confirmColor: '#d9354a',
    })
    if (!second.confirm) {
      return
    }
    await deleteAccountRemote()
    await logout()
    void Taro.reLaunch({ url: '/pages/welcome/index' })
  }, [logout])

  const placeholder = useCallback((title: string) => {
    void Taro.showToast({ title: `${title}即将上线`, icon: 'none' })
  }, [])

  if (isGuest) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.headerWrap} style={{ paddingTop: headerPaddingTop }}>
          <Text className={styles.title}>我的</Text>
        </View>
        <View className={styles.guestPanel}>
          <Text className={styles.guestTitle}>登录后管理宝宝档案</Text>
          <Text className={styles.guestText}>同步周龄、导出成长数据，也能安全保留 AI 问答历史。</Text>
          <View
            className={styles.loginButton}
            onClick={() => void Taro.reLaunch({ url: '/pages/welcome/index' })}
          >
            <Text>微信一键登录</Text>
          </View>
        </View>
        <View className={styles.card}>
          <MenuRow
            icon='/assets/mine/profile_help_blue_q.png'
            title='帮助与反馈'
            onClick={() => placeholder('帮助与反馈')}
          />
          <MenuRow
            icon='/assets/mine/profile_info_i_icon.png'
            title='用户协议'
            onClick={() => void Taro.navigateTo({ url: '/pages/legal/terms/index' })}
          />
          <MenuRow
            icon='/assets/mine/profile_disclaimer_icon_final.png'
            title='免责声明'
            onClick={navigateToDisclaimer}
          />
        </View>
      </View>
    )
  }

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.headerWrap} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.title}>我的</Text>
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.tabContent}>
          <View className={styles.profileCard}>
            <View className={styles.avatarWrap} onClick={openBabyPicker}>
              <MediaImage className={styles.avatar} src={activeBaby?.avatarUrl || DEFAULT_AVATAR} mode='aspectFill' />
              <MediaImage className={styles.cameraIcon} src='/assets/mine/profile_camera_icon.png' mode='aspectFit' />
            </View>
            <View className={styles.profileInfo}>
              <View className={styles.nameRow}>
                <Text className={styles.babyName}>{activeBaby?.name ?? '添加宝宝'}</Text>
                {activeBaby?.gender === 'female' ? (
                  <MediaImage className={styles.genderIcon} src='/assets/mine/profile_gender_female.png' mode='aspectFit' />
                ) : null}
              </View>
              <View className={styles.ageRow}>
                <Text>{formatBabyAge(activeBaby)}</Text>
                <MediaImage className={styles.infoIcon} src='/assets/mine/profile_info_i_icon.png' mode='aspectFit' />
              </View>
              <Text className={styles.birthText}>{formatBirthText(activeBaby)}</Text>
            </View>
            <View className={styles.editButton} onClick={openBabyEdit}>
              <MediaImage src='/assets/mine/profile_edit_icon.png' className={styles.editIcon} mode='aspectFit' />
              <Text>编辑</Text>
            </View>

            {canAddBaby ? (
              <View className={styles.babySwitcher}>
                <View className={styles.addBabyButton} onClick={openBabyCreate}>
                  <Text className={styles.addBabyPlus}>＋</Text>
                </View>
              </View>
            ) : null}
          </View>

          <View className={styles.reportCard}>
            <View className={styles.sectionTitleRow}>
              <Text className={styles.sectionIcon}>▥</Text>
              <Text className={styles.sectionTitle}>
                {activeBabyIsDue ? '孕期准备' : '成长数据'}
              </Text>
            </View>
            <View className={styles.reportBody}>
              <View className={styles.reportMain}>
                <View className={styles.reportCover}>
                  <Text className={styles.reportCoverTitle}>
                    {activeBabyIsDue
                      ? activeBaby?.dueAgeLabel ?? '孕期档案'
                      : latestReport?.title ?? '成长简报'}
                  </Text>
                  <Text className={styles.reportChart}>
                    {activeBabyIsDue ? '♡  ♡  ♡' : '▁▃▆▇  ⌁⌁⌁'}
                  </Text>
                </View>
                <View className={styles.reportInfo}>
                  <Text className={styles.reportTitle}>
                    {activeBabyIsDue ? '待产准备概览' : '最新周报'}
                  </Text>
                  <Text className={styles.reportDate}>
                    {activeBabyIsDue
                      ? activeBaby?.expectedDate
                        ? `预产期 ${activeBaby.expectedDate}`
                        : '完善预产期后显示'
                      : latestReport
                        ? formatReportPeriod(
                            latestReport.periodStart,
                            latestReport.periodEnd,
                          )
                        : '每周一更新'}
                  </Text>
                  <Text className={styles.reportDesc}>
                    {activeBabyIsDue
                      ? '出生前可查看待产包、胎教内容与孕期科普；宝宝出生后再生成成长周报。'
                      : latestReport?.summary ??
                        '系统会在每周一为已出生宝宝自动生成上一周成长简报。'}
                  </Text>
                </View>
              </View>
              <View
                className={styles.reportButton}
                onClick={activeBabyIsDue ? openBirthTransition : openReportDetail}
              >
                <Text>{activeBabyIsDue ? '宝宝出生了？登记生日 →' : '查看完整周报 →'}</Text>
              </View>
            </View>
          </View>

          {!activeBabyIsDue ? (
            <View className={styles.card}>
              <MenuRow
                icon='/assets/mine/profile_reminder_red_bell.png'
                title='健康日程'
                extra={scheduleMenuExtra}
                onClick={openVaccineSchedule}
              />
            </View>
          ) : null}

          <View className={styles.twoColumn}>
            <View className={styles.card}>
              <MenuRow icon='/assets/mine/profile_settings_blue_gear.png' title='设置' onClick={() => placeholder('设置')} />
              <MenuRow icon='/assets/mine/profile_reminder_red_bell.png' title='提醒管理' onClick={() => void Taro.navigateTo({ url: '/pages/mine/reminders/index' })} />
              <View className={styles.fontRow}>
                <MediaImage className={styles.menuIcon} src='/assets/mine/profile_font_size_blue_A.png' mode='aspectFit' />
                <Text className={styles.fontTitle}>字体大小</Text>
                <View className={styles.fontChoices}>
                  {(
                    [
                      { scale: 'small' as AppFontScale, label: 'A-' },
                      { scale: 'medium' as AppFontScale, label: 'A' },
                      { scale: 'large' as AppFontScale, label: 'A+' },
                    ] as const
                  ).map((item) => (
                    <Text
                      key={item.scale}
                      className={`${styles.fontChoice} ${fontScale === item.scale ? styles.fontChoiceActive : ''}`}
                      onClick={() => setFont(item.scale)}
                    >
                      {item.label}
                    </Text>
                  ))}
                </View>
              </View>
              <MenuRow icon='/assets/mine/profile_skin_purple_palette.png' title='皮肤与模式' onClick={() => placeholder('皮肤与模式')} />
            </View>

            <View className={styles.card}>
              <View className={styles.cardHeader}>
                <MediaImage className={styles.menuIcon} src='/assets/mine/profile_data_green_db.png' mode='aspectFit' />
                <Text className={styles.cardHeaderText}>数据管理</Text>
              </View>
              <MenuRow icon='/assets/mine/profile_data_green_db.png' title='补录历史数据' onClick={() => void Taro.switchTab({ url: '/pages/growth/index' })} />
              <MenuRow icon='/assets/mine/profile_export_data_icon.png' title='导出成长数据' onClick={() => void Taro.navigateTo({ url: '/pages/mine/export/index' })} />
              <MenuRow icon='/assets/mine/profile_delete_red_bin.png' title='注销账户' danger onClick={() => void handleDeleteAccount()} />
            </View>
          </View>

          <View className={styles.card}>
            <View className={styles.cardHeader}>
              <MediaImage className={styles.menuIcon} src='/assets/mine/profile_other_yellow_star.png' mode='aspectFit' />
              <Text className={styles.cardHeaderText}>其他</Text>
            </View>
            <MenuRow icon='/assets/mine/profile_ai_purple_chat.png' title='AI 问答历史' onClick={() => void Taro.navigateTo({ url: '/pages/ai-assistant/history/index' })} />
            {activeBabyIsDue ? (
              <MenuRow icon='/assets/mine/profile_other_yellow_star.png' title='胎教收藏' extra='本机' onClick={openPrenatalFavorites} />
            ) : null}
            <MenuRow icon='/assets/mine/profile_help_blue_q.png' title='帮助与反馈' onClick={() => placeholder('帮助与反馈')} />
            <MenuRow icon='/assets/mine/profile_info_i_icon.png' title='用户协议' onClick={() => void Taro.navigateTo({ url: '/pages/legal/terms/index' })} />
            <MenuRow icon='/assets/mine/profile_disclaimer_icon_final.png' title='免责声明' onClick={navigateToDisclaimer} />
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
