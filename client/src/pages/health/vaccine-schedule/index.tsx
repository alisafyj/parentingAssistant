/**
 * 接种与健康日程独立页：小豆苗式进度表
 */
import { Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useMemo } from 'react'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { HealthScheduleContent } from './components/HealthScheduleContent'
import styles from './index.module.scss'

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}

export default function VaccineSchedulePage() {
  const router = useRouter()
  const { currentBaby, fontScale } = useAppContext()
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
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
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.back} onClick={handleBack}>
          ‹
        </Text>
        <Text className={styles.title}>健康日程</Text>
        <View className={styles.headerLinks}>
          <Text className={styles.link} onClick={openManagePlan}>
            管理计划
          </Text>
          <Text className={styles.link} onClick={openReminders}>
            提醒
          </Text>
        </View>
      </View>

      <View className={styles.body}>
        <HealthScheduleContent
          babyId={babyId}
          highlightItemId={highlightItemId}
          showHint
        />
      </View>
    </View>
  )
}
