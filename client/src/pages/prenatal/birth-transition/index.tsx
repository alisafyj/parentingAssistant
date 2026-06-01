/**
 * 转出生向导：确认出生 → 填写生日 → 欢迎页（含默认小名改名引导）。
 */
import { Input, Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { getBabyWeekAge } from '../../../api/auth'
import { updateBabyProfile } from '../../../api/baby'
import {
  DEFAULT_DUE_BABY_NAME,
  isDefaultDueBabyName,
} from '../../../constants/baby-default-names'
import { useAppContext } from '../../../context/AppContext'
import { clearWeeklyPlanCache } from '../../early-edu/utils/weekly-plan-cache'
import { emitBabyProfileChanged } from '../../../utils/baby-profile-changed'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

type Step = 'confirm' | 'birthday' | 'success'

const STEP_ORDER: Step[] = ['confirm', 'birthday', 'success']

const STEP_META: Record<
  Step,
  { pill: string; emoji: string; title: string; subtitle: string }
> = {
  confirm: {
    pill: '第 1 步 · 确认状态',
    emoji: '🌱',
    title: '宝宝是否已经出生？',
    subtitle:
      '填写真实出生日期后，将按周龄推荐首页、早教与成长内容。预产期会保留在档案中供参考。',
  },
  birthday: {
    pill: '第 2 步 · 出生日期',
    emoji: '📅',
    title: '填写宝宝出生日期',
    subtitle:
      '不能晚于今天；早产宝宝请按实际出生日填写，系统会按真实周龄匹配内容。',
  },
  success: {
    pill: '第 3 步 · 完成登记',
    emoji: '✨',
    title: '欢迎来到这个世界',
    subtitle:
      '从今天起，小周会按出生第 0 周陪你记录成长。快去首页看看本周推荐吧。',
  },
}

/** 键盘弹起时与光标保持间距，减少输入框被遮挡 */
const INPUT_CURSOR_SPACING = 120

interface BirthTransitionShellProps {
  step: Step
  fontScale: string
  onBack: () => void
  children: ReactNode
  subtitleOverride?: string
}

function BirthTransitionShell({
  step,
  fontScale,
  onBack,
  children,
  subtitleOverride,
}: BirthTransitionShellProps) {
  const meta = STEP_META[step]
  const stepIndex = STEP_ORDER.indexOf(step)

  return (
    <View className={`${styles.page} ${fontScale}`}>
      <View className={styles.navBar}>
        <Text className={styles.backButton} onClick={onBack}>
          ‹
        </Text>
        <Text className={styles.navTitle}>出生日期登记</Text>
      </View>

      <ScrollView
        className={styles.scroll}
        scrollY
        enhanced
        showScrollbar={false}
        scrollWithAnimation
        enableBackToTop={false}
      >
        <View className={styles.scrollInner}>
          <View className={styles.hero}>
            <View className={styles.heroGlow} />
            <View className={styles.stepRow}>
              <Text className={styles.stepPill}>{meta.pill}</Text>
              <Text className={styles.heroEmoji}>{meta.emoji}</Text>
            </View>
            <Text className={styles.title}>{meta.title}</Text>
            <Text className={styles.subtitle}>
              {subtitleOverride ?? meta.subtitle}
            </Text>
            <View className={styles.stepDots}>
              {STEP_ORDER.map((key, index) => (
                <View
                  key={key}
                  className={`${styles.stepDot} ${
                    index <= stepIndex ? styles.stepDotActive : ''
                  }`}
                />
              ))}
            </View>
          </View>

          <View className={styles.card}>{children}</View>

          <Text className={styles.disclaimer}>
            本工具仅提供健康科普信息，不构成医疗建议或诊断。
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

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
  const fontClass = FONT_SCALE_CLASS_MAP[fontScale]
  const [step, setStep] = useState<Step>('confirm')
  const [birthDate, setBirthDate] = useState(todayYmd())
  const [saving, setSaving] = useState(false)
  const [babyName, setBabyName] = useState('')
  const [needsRename, setNeedsRename] = useState(false)
  const [savingName, setSavingName] = useState(false)

  const successSubtitle = useMemo(() => {
    if (step !== 'success') {
      return undefined
    }
    if (needsRename) {
      return `出生日期已保存。孕期我们暂时叫 TA「${DEFAULT_DUE_BABY_NAME}」，现在起个专属小名，首页与成长记录都会更亲切。`
    }
    return STEP_META.success.subtitle
  }, [needsRename, step])

  const handleBack = useCallback(() => {
    if (step === 'birthday') {
      setStep('confirm')
      return
    }
    if (Taro.getCurrentPages().length > 1) {
      void Taro.navigateBack()
      return
    }
    void Taro.switchTab({ url: '/pages/index/index' })
  }, [step])

  const handleSaveBirth = useCallback(async () => {
    if (!babyId) {
      return
    }
    setSaving(true)
    try {
      const updated = await updateBabyProfile(babyId, {
        birthDate,
      })
      clearWeeklyPlanCache(babyId)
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
        daysUntilDue: null,
        pregnancyWeek: null,
        dueAgeLabel: null,
      })
      emitBabyProfileChanged({ babyId: updated.id, profileMode: 'born' })
      setBabyName(updated.name)
      setNeedsRename(isDefaultDueBabyName(updated.name))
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

  const goBabyEdit = useCallback(() => {
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/mine/baby-edit/index?babyId=${babyId}`,
    })
  }, [babyId])

  const handleSaveBabyName = useCallback(async () => {
    const trimmed = babyName.trim()
    if (!babyId) {
      return
    }
    if (!trimmed) {
      void Taro.showToast({ title: '请输入宝宝小名', icon: 'none' })
      return
    }
    if (trimmed.length > 20) {
      void Taro.showToast({ title: '小名不超过 20 个字', icon: 'none' })
      return
    }
    setSavingName(true)
    try {
      const updated = await updateBabyProfile(babyId, { name: trimmed })
      setCurrentBaby((prev) =>
        prev?.id === updated.id ? { ...prev, name: updated.name } : prev,
      )
      setBabyName(updated.name)
      setNeedsRename(false)
      void Taro.showToast({ title: '小名已保存', icon: 'success' })
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '保存失败',
        icon: 'none',
      })
    } finally {
      setSavingName(false)
    }
  }, [babyId, babyName, setCurrentBaby])

  if (step === 'confirm') {
    return (
      <BirthTransitionShell step='confirm' fontScale={fontClass} onBack={handleBack}>
        <View
          className={styles.primaryBtn}
          onClick={() => setStep('birthday')}
        >
          <Text>已出生，填写生日</Text>
        </View>
        <View className={styles.secondaryBtn} onClick={() => Taro.navigateBack()}>
          <Text>还在等待，稍后再说</Text>
        </View>
      </BirthTransitionShell>
    )
  }

  if (step === 'birthday') {
    return (
      <BirthTransitionShell step='birthday' fontScale={fontClass} onBack={handleBack}>
        <Text className={styles.fieldLabel}>出生日期</Text>
        <Picker
          mode='date'
          value={birthDate}
          end={todayYmd()}
          onChange={(event) => setBirthDate(event.detail.value)}
        >
          <View className={styles.dateField}>
            <Text className={styles.dateValue}>{birthDate}</Text>
            <Text className={styles.dateHint}>点击修改</Text>
          </View>
        </Picker>
        <Text className={styles.tip}>保存后将切换为出生后模式，并按该日期计算周龄</Text>
        <View
          className={`${styles.primaryBtn} ${saving ? styles.primaryBtnDisabled : ''}`}
          onClick={() => {
            if (!saving) {
              void handleSaveBirth()
            }
          }}
        >
          <Text>{saving ? '保存中...' : '确认并切换为已出生'}</Text>
        </View>
      </BirthTransitionShell>
    )
  }

  return (
    <BirthTransitionShell
      step='success'
      fontScale={fontClass}
      onBack={handleBack}
      subtitleOverride={successSubtitle}
    >
      {needsRename ? (
        <>
          <View className={styles.renameCard}>
            <Text className={styles.fieldLabel}>给宝宝起个小名</Text>
            <View className={styles.nameField}>
              <Input
                className={styles.nameInput}
                value={babyName}
                maxlength={20}
                placeholder='例如：小橙子、豆豆'
                placeholderClass={styles.inputPlaceholder}
                adjustPosition
                holdKeyboard
                cursorSpacing={INPUT_CURSOR_SPACING}
                confirmType='done'
                onConfirm={() => {
                  if (!savingName) {
                    void handleSaveBabyName()
                  }
                }}
                onInput={(event) => setBabyName(event.detail.value)}
              />
            </View>
            <Text className={styles.tip}>
              支持 1–20 个字。当前暂用
              <Text className={styles.highlightName}>「{DEFAULT_DUE_BABY_NAME}」</Text>
              ，保存后顶栏会显示新名字
            </Text>
          </View>
          <View
            className={`${styles.primaryBtn} ${savingName ? styles.primaryBtnDisabled : ''}`}
            onClick={() => {
              if (!savingName) {
                void handleSaveBabyName()
              }
            }}
          >
            <Text>{savingName ? '保存中...' : '保存小名'}</Text>
          </View>
          <View className={styles.secondaryBtn} onClick={goBabyEdit}>
            <Text>去档案页完善更多信息</Text>
          </View>
          <View className={styles.linkBtn} onClick={goHome}>
            <Text>稍后再说，先去首页</Text>
          </View>
        </>
      ) : (
        <>
          <Text className={styles.tip}>
            已登记出生日期，小周会按周龄为你推送游戏与成长建议。
          </Text>
          <View className={styles.primaryBtn} onClick={goHome}>
            <Text>去看看宝宝首页</Text>
          </View>
          <View className={styles.secondaryBtn} onClick={goGrowth}>
            <Text>记录第一次喂奶</Text>
          </View>
          <View className={styles.linkBtn} onClick={goBabyEdit}>
            <Text>修改宝宝档案</Text>
          </View>
        </>
      )}
    </BirthTransitionShell>
  )
}
