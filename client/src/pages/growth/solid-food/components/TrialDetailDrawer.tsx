/**
 * 单食物排敏详情半屏抽屉（L2）。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { useCallback, useEffect, useState } from 'react'
import {
  getSolidFoodTrialDetail,
  type SolidFoodTrialDetailView,
} from '../../../../api/nutrition'
import { formatFirstLastRange } from '../utils/solid-food-format'
import styles from '../index.module.scss'
import { createGuestTrialDetail } from '../sample-solid-food'
import { FoodAvatar } from './FoodAvatar'
import { TrialAttemptTimeline } from './TrialAttemptTimeline'
import { TrialSafetyBadge } from './TrialSafetyBadge'

export interface TrialDetailDrawerProps {
  babyId?: string
  isGuest: boolean
  foodKey: string | null
  refreshKey?: number
  onBack: () => void
  onClose: () => void
  onOpenFoodLibrary?: (foodItemId: string) => void
  onAddPhoto?: (payload: {
    planId: string
    foodName: string
    photoUrl: string | null
    photoNote: string | null
  }) => void
}

export function TrialDetailDrawer({
  babyId,
  isGuest,
  foodKey,
  refreshKey = 0,
  onBack,
  onClose,
  onOpenFoodLibrary,
  onAddPhoto,
}: TrialDetailDrawerProps) {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<SolidFoodTrialDetailView | null>(null)

  const loadDetail = useCallback(async () => {
    if (!foodKey) {
      return
    }
    if (isGuest) {
      setDetail(createGuestTrialDetail(foodKey))
      return
    }
    setLoading(true)
    try {
      const result = await getSolidFoodTrialDetail({ babyId, foodKey })
      setDetail(result)
    } finally {
      setLoading(false)
    }
  }, [babyId, foodKey, isGuest])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail, refreshKey])

  if (!foodKey) {
    return null
  }

  return (
    <View className={`${styles.drawerMask} ${styles.trialDetailMask}`} catchMove>
      <View className={`${styles.drawer} ${styles.trialDetailDrawer}`} catchMove>
        <View className={styles.drawerHandle} />
        <View className={styles.trialDetailHeader}>
          <View className={styles.trialDetailBack} onClick={onBack}>
            <Text>‹ 返回</Text>
          </View>
          <Text className={styles.trialDetailTitle}>{detail?.foodName ?? '加载中…'}</Text>
          <View className={styles.drawerClose} onClick={onClose}>
            <Text>×</Text>
          </View>
        </View>

        <ScrollView scrollY className={styles.trialDetailScroll} enhanced showScrollbar={false}>
          {loading || !detail ? (
            <View className={styles.trialEmptyHint}>
              <Text>加载中…</Text>
            </View>
          ) : (
            <>
              <View className={styles.trialDetailHero}>
                <FoodAvatar
                  name={detail.foodName}
                  imageUrl={detail.coverUrl}
                  size='lg'
                  className={styles.trialDetailAvatar}
                />
                <View className={styles.trialDetailHeroText}>
                  <View className={styles.trialDetailHeroTop}>
                    <TrialSafetyBadge status={detail.safetyStatus} />
                    <Text className={styles.trialDetailCount}>共尝试 {detail.trialCount} 次</Text>
                  </View>
                  <Text className={styles.trialDetailDates}>
                    {formatFirstLastRange(detail.firstTriedAt, detail.lastTriedAt)}
                  </Text>
                  {detail.stageLabel ? (
                    <Text className={styles.trialDetailTag}>{detail.stageLabel}</Text>
                  ) : null}
                  {detail.foodItemId && onOpenFoodLibrary ? (
                    <View
                      className={styles.trialDetailLink}
                      onClick={() => onOpenFoodLibrary(detail.foodItemId!)}
                    >
                      <Text>查看食物做法 ›</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {detail.safetyStatus === 'paused' ? (
                <View className={styles.trialWarnBanner}>
                  <Text>
                    若出现皮疹、呕吐、腹泻等异常，请停止该食物并咨询医生。本工具不构成医疗建议。
                  </Text>
                </View>
              ) : null}

              {detail.introTip ? (
                <View className={styles.trialIntroCard}>
                  <Text>{detail.introTip}</Text>
                </View>
              ) : null}

              <Text className={styles.trialSectionTitle}>尝试记录</Text>
              <TrialAttemptTimeline
                attempts={detail.attempts}
                foodName={detail.foodName}
                onAddPhoto={onAddPhoto}
              />
            </>
          )}
        </ScrollView>
      </View>
    </View>
  )
}
