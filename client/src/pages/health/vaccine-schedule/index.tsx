/**
 * 接种与健康日程独立页：小豆苗式进度表
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useMemo } from 'react'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { HealthScheduleContent } from './components/HealthScheduleContent'
import { getHealthScheduleNavMetrics } from './utils/nav-layout'
import styles from './index.module.scss'

export default function VaccineSchedulePage() {
  const router = useRouter()
  const { currentBaby, fontScale } = useAppContext()
  const navMetrics = useMemo(() => getHealthScheduleNavMetrics(), [])
  const babyId = router.params.babyId ?? currentBaby?.id
  const highlightItemId = router.params.itemId

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const openReminders = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/mine/reminders/index' })
  }, [])

  const openManagePlan = useCallback(() => {
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/health/vaccine-schedule/settings/index?babyId=${babyId}`,
    })
  }, [babyId])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View
        className={styles.header}
        style={{
          paddingTop: `${navMetrics.headerPaddingTopPx}px`,
          paddingRight: `${navMetrics.headerPaddingRightPx}px`,
        }}
      >
        <View className={styles.headerTop}>
          <Text className={styles.back} onClick={handleBack}>
            ‹
          </Text>
          <Text className={styles.title}>健康日程</Text>
          <View className={styles.headerActions}>
            <Text className={styles.toolbarBtn} onClick={openManagePlan}>
              管理计划
            </Text>
            <Text className={styles.toolbarBtn} onClick={openReminders}>
              提醒
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className={styles.bodyScroll}
        scrollY
        enhanced
        showScrollbar={false}
      >
        <HealthScheduleContent
          babyId={babyId}
          highlightItemId={highlightItemId}
          showHint
          embedded
        />
      </ScrollView>
    </View>
  )
}
