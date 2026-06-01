/**
 * 转出生向导：确认出生 → 填写生日 → 欢迎页。
 */
import { Picker, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useState } from 'react'
import { getBabyWeekAge } from '../../../api/auth'
import { updateBabyProfile } from '../../../api/baby'
import { useAppContext } from '../../../context/AppContext'
import { emitBabyProfileChanged } from '../../../utils/baby-profile-changed'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

type Step = 'confirm' | 'birthday' | 'success'

function todayYmd(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function BirthTransitionPage() {
  const router = useRouter()
  const babyId = router.params.babyId ?? ''
  const { fontScale, setCurrentBaby } = useAppContext()
  const [step, setStep] = useState<Step>('confirm')
  const [birthDate, setBirthDate] = useState(todayYmd())
  const [saving, setSaving] = useState(false)

  const handleBack = useCallback(() => {
    if (Taro.getCurrentPages().length > 1) {
      void Taro.navigateBack()
      return
    }
    void Taro.switchTab({ url: '/pages/index/index' })
  }, [])

  const handleSaveBirth = useCallback(async () => {
    if (!babyId) {
      return
    }
    setSaving(true)
    try {
      const updated = await updateBabyProfile(babyId, {
        birthDate,
      })
      const weekAge = await getBabyWeekAge(updated.id)
      setCurrentBaby({
        id: updated.id,
        name: updated.name,
        gender: updated.gender,
        profileMode: 'born',
        expectedDate: updated.expectedDate ?? null,
        birthDate: updated.birthDate ?? birthDate,
        weekNumber: weekAge.weekNumber,
        dayInWeek: weekAge.dayInWeek,
        daysSinceBirth: weekAge.daysSinceBirth,
      })
      emitBabyProfileChanged({ babyId: updated.id, profileMode: 'born' })
      setStep('success')
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '保存失败',
        icon: 'none',
      })
    } finally {
      setSaving(false)
    }
  }, [babyId, birthDate, setCurrentBaby])

  const goHome = useCallback(() => {
    void Taro.switchTab({ url: '/pages/index/index' })
  }, [])

  const goGrowth = useCallback(() => {
    void Taro.switchTab({ url: '/pages/growth/index' })
  }, [])

  if (step === 'confirm') {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.navBar}>
          <Text className={styles.backButton} onClick={handleBack}>‹</Text>
          <Text className={styles.navTitle}>出生日期登记</Text>
        </View>
        <View className={styles.header}>
          <Text className={styles.title}>宝宝是否已经出生？</Text>
          <Text className={styles.subtitle}>
            填写真实出生日期后，将按周龄为你推荐首页、早教与成长内容。预产期会保留在档案中供参考。
          </Text>
        </View>
        <View className={styles.card}>
          <View className={styles.primaryBtn} onClick={() => setStep('birthday')}>
            <Text>已出生，填写生日</Text>
          </View>
          <View className={styles.secondaryBtn} onClick={() => Taro.navigateBack()}>
            <Text>还在等待，稍后再说</Text>
          </View>
        </View>
        <Text className={styles.disclaimer}>
          本工具仅提供健康科普信息，不构成医疗建议或诊断。
        </Text>
      </View>
    )
  }

  if (step === 'birthday') {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.navBar}>
          <Text className={styles.backButton} onClick={handleBack}>‹</Text>
          <Text className={styles.navTitle}>出生日期登记</Text>
        </View>
        <View className={styles.header}>
          <Text className={styles.title}>填写宝宝出生日期</Text>
          <Text className={styles.subtitle}>
            出生日期不能晚于今天；若宝宝早产，可按实际出生日期填写，系统将按实际周龄匹配内容。
          </Text>
        </View>
        <View className={styles.card}>
          <Text className={styles.label}>出生日期</Text>
          <Picker mode='date' value={birthDate} end={todayYmd()} onChange={(e) => setBirthDate(e.detail.value)}>
            <Text className={styles.dateValue}>{birthDate}</Text>
          </Picker>
          <Text className={styles.tip}>点击上方日期可修改</Text>
          <View
            className={styles.primaryBtn}
            onClick={() => {
              if (!saving) {
                void handleSaveBirth()
              }
            }}
          >
            <Text>{saving ? '保存中...' : '确认并切换为已出生'}</Text>
          </View>
        </View>
        <Text className={styles.disclaimer}>
          本工具仅提供健康科普信息，不构成医疗建议或诊断。
        </Text>
      </View>
    )
  }

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.navBar}>
        <Text className={styles.backButton} onClick={handleBack}>‹</Text>
        <Text className={styles.navTitle}>出生日期登记</Text>
      </View>
      <View className={styles.header}>
        <Text className={styles.title}>欢迎来到这个世界</Text>
        <Text className={styles.subtitle}>
          从今天起，小周会按出生第 0 周陪你记录成长。快去首页看看本周推荐吧。
        </Text>
      </View>
      <View className={styles.card}>
        <View className={styles.primaryBtn} onClick={goHome}>
          <Text>去看看宝宝首页</Text>
        </View>
        <View className={styles.secondaryBtn} onClick={goGrowth}>
          <Text>记录第一次喂奶</Text>
        </View>
      </View>
    </View>
  )
}
