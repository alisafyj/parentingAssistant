/**
 * 首页 - 今日育儿简报全屏预览与导出。
 */
import { Canvas, ScrollView, Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import Taro from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import type { BornHomeDashboard } from '../../../api/home'
import { HOME_ASSETS } from '../constants'
import { resolveTodayActionIcon } from '../utils/home-ui'
import {
  getBriefingCanvasId,
  renderBriefingPoster,
  saveBriefingImage,
  shareBriefingImage,
} from '../utils/briefing-poster'
import styles from '../index.module.scss'

export interface DailyBriefingSheetProps {
  dashboard: BornHomeDashboard
  onClose: () => void
}

function todayLabel(): string {
  const date = new Date()
  const weekNames = ['日', '一', '二', '三', '四', '五', '六']
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · 周${weekNames[date.getDay()]}`
}

export function DailyBriefingSheet({ dashboard, onClose }: DailyBriefingSheetProps) {
  const [exporting, setExporting] = useState(false)
  const headerPaddingTop = useMemo(() => {
    try {
      const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
      return `${height + 12}px`
    } catch {
      return '88rpx'
    }
  }, [])

  const handleExport = useCallback(async (mode: 'save' | 'share') => {
    if (exporting) {
      return
    }
    setExporting(true)
    try {
      await Taro.nextTick()
      // 等待 Canvas 节点就绪后再绘制，避免导出旧版 plain 样式或空白图
      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 80)
      })
      const tempFilePath = await renderBriefingPoster(dashboard)
      if (mode === 'save') {
        await saveBriefingImage(tempFilePath)
      } else {
        await shareBriefingImage(tempFilePath)
      }
    } catch {
      void Taro.showToast({ title: '生成简报失败，请重试', icon: 'none' })
    } finally {
      setExporting(false)
    }
  }, [dashboard, exporting])

  return (
    <View className={styles.briefingOverlay} catchMove>
      <View className={styles.briefingBackdrop}>
        <View className={styles.briefingGlowA} />
        <View className={styles.briefingGlowB} />
      </View>

      <View className={styles.briefingPanel} catchMove>
        <View className={styles.briefingHero} style={{ paddingTop: headerPaddingTop }}>
          <View className={styles.briefingHeroTop}>
            <View className={styles.briefingCloseBtn} onClick={onClose}>
              <Text className={styles.briefingCloseIcon}>×</Text>
            </View>
            <View className={styles.briefingDateBadge}>
              <Text>{todayLabel()}</Text>
            </View>
          </View>

          <Text className={styles.briefingHeroKicker}>Daily Brief</Text>
          <Text className={styles.briefingHeroTitle}>今日育儿简报</Text>
          <View className={styles.briefingBabyChip}>
            <Text className={styles.briefingBabyName}>{dashboard.baby.name}</Text>
            <Text className={styles.briefingBabyAge}>{dashboard.baby.ageLabel}</Text>
          </View>
        </View>

        <ScrollView className={styles.briefingScroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.briefingPreview}>
            <View className={`${styles.briefingCard} ${styles.briefingCardMilestone}`}>
              <View className={`${styles.briefingCardAccent} ${styles.briefingAccentMilestone}`} />
              <View className={`${styles.briefingCardHeadStrip} ${styles.briefingHeadStripMilestone}`}>
                <View className={styles.briefingCardHead}>
                  <View className={`${styles.briefingIconWrap} ${styles.briefingIconMilestone}`}>
                    <MediaImage className={styles.briefingCardIcon} src={HOME_ASSETS.milestone} mode='aspectFit' />
                  </View>
                  <Text className={styles.briefingCardLabel}>发育里程碑</Text>
                </View>
              </View>
              <View className={styles.briefingCardMain}>
                <Text className={styles.briefingCardTitle}>{dashboard.milestoneCard.title}</Text>
                <View className={`${styles.briefingTitleDivider} ${styles.briefingTitleDividerMilestone}`} />
                <Text className={styles.briefingCardText}>{dashboard.milestoneCard.content}</Text>
                {dashboard.milestoneCard.achieved ? (
                  <View className={styles.briefingTagDone}>
                    <Text>本周已记录 ✓</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View className={`${styles.briefingCard} ${styles.briefingCardGame}`}>
              <View className={`${styles.briefingCardAccent} ${styles.briefingAccentGame}`} />
              <View className={`${styles.briefingCardHeadStrip} ${styles.briefingHeadStripGame}`}>
                <View className={styles.briefingCardHead}>
                  <View className={`${styles.briefingIconWrap} ${styles.briefingIconGame}`}>
                    <MediaImage className={styles.briefingCardIcon} src={HOME_ASSETS.game} mode='aspectFit' />
                  </View>
                  <Text className={styles.briefingCardLabel}>亲子游戏</Text>
                </View>
              </View>
              <View className={styles.briefingCardMain}>
                <Text className={styles.briefingCardTitle}>本周的亲子时光</Text>
                <View className={`${styles.briefingTitleDivider} ${styles.briefingTitleDividerGame}`} />
                <Text className={styles.briefingCardText}>{dashboard.gameCard.description}</Text>
              </View>
            </View>

            {dashboard.todayActions.length > 0 ? (
              <View className={`${styles.briefingCard} ${styles.briefingCardActions}`}>
                <View className={`${styles.briefingCardAccent} ${styles.briefingAccentAction}`} />
                <View className={styles.briefingCardHead}>
                  <View className={`${styles.briefingIconWrap} ${styles.briefingIconAction}`}>
                    <Text className={styles.briefingIconEmoji}>☀</Text>
                  </View>
                  <Text className={styles.briefingCardLabel}>今日行动</Text>
                </View>
                {dashboard.todayActions.slice(0, 3).map((action) => (
                  <View key={action.id} className={styles.briefingActionRow}>
                    <MediaImage
                      className={styles.briefingActionIcon}
                      src={resolveTodayActionIcon(action.type)}
                      mode='aspectFit'
                    />
                    <View className={styles.briefingActionBody}>
                      <Text className={styles.briefingActionText}>{action.text}</Text>
                      <Text className={styles.briefingActionHint}>{action.actionText}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

            <View className={styles.briefingQuoteCard}>
              <MediaImage className={styles.briefingQuoteBg} src={HOME_ASSETS.quoteBg} mode='aspectFill' />
              <View className={styles.briefingQuoteInner}>
                <Text className={styles.briefingQuoteLabel}>给父母的一句话</Text>
                <Text className={styles.briefingQuoteText}>{dashboard.quote.text}</Text>
              </View>
            </View>

            <Text className={styles.briefingFooter}>
              本工具仅提供健康科普信息，不构成医疗建议或诊断。
            </Text>
          </View>
        </ScrollView>

        <View className={styles.briefingActions}>
          <View
            className={`${styles.briefingActionBtn} ${exporting ? styles.briefingActionDisabled : ''}`}
            onClick={() => void handleExport('save')}
          >
            <Text className={styles.briefingActionBtnText}>{exporting ? '生成中…' : '保存图片'}</Text>
          </View>
          <View
            className={`${styles.briefingActionBtn} ${styles.briefingActionPrimary} ${exporting ? styles.briefingActionDisabled : ''}`}
            onClick={() => void handleExport('share')}
          >
            <Text className={styles.briefingActionBtnText}>{exporting ? '生成中…' : '分享给家人'}</Text>
          </View>
        </View>
      </View>

      <Canvas
        type='2d'
        id={getBriefingCanvasId()}
        canvasId={getBriefingCanvasId()}
        className={styles.briefingCanvas}
      />
    </View>
  )
}
