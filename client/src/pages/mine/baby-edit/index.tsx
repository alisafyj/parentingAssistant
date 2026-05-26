/**
 * 我的-宝宝档案编辑页。
 */
import { Input, Picker, ScrollView, Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  listBabies,
  updateBabyProfile,
  type BabyFeedingType,
  type BabyGender,
  type BabyListItem,
} from '../../../api/baby'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

const DEFAULT_AVATAR = '/assets/mine/profile_gender_female.png'
const GENDER_OPTIONS: Array<{ label: string; value: BabyGender }> = [
  { label: '女宝', value: 'female' },
  { label: '男宝', value: 'male' },
  { label: '暂不透露', value: 'undisclosed' },
]
const FEEDING_OPTIONS: Array<{ label: string; value: BabyFeedingType | '' }> = [
  { label: '未设置', value: '' },
  { label: '母乳', value: 'breast' },
  { label: '配方奶', value: 'formula' },
  { label: '混合喂养', value: 'mixed' },
]

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}

function todayYmd(): string {
  const date = new Date()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export default function BabyEditPage() {
  const { currentBaby, fontScale, setCurrentBaby } = useAppContext()
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const [baby, setBaby] = useState<BabyListItem | null>(null)
  const [name, setName] = useState('')
  const [gender, setGender] = useState<BabyGender>('undisclosed')
  const [mode, setMode] = useState<'born' | 'due'>('born')
  const [birthDate, setBirthDate] = useState(todayYmd())
  const [expectedDate, setExpectedDate] = useState(todayYmd())
  const [feedingType, setFeedingType] = useState<BabyFeedingType | ''>('')
  const [allergyInfo, setAllergyInfo] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const babyId = Taro.getCurrentInstance().router?.params?.babyId ?? currentBaby?.id

  useEffect(() => {
    async function load() {
      if (!babyId) {
        return
      }
      const babies = await listBabies()
      const current = babies.find((item) => item.id === babyId) ?? null
      if (!current) {
        return
      }
      setBaby(current)
      setName(current.name)
      setGender(current.gender)
      setMode(current.expectedDate ? 'due' : 'born')
      setBirthDate(current.birthDate ?? todayYmd())
      setExpectedDate(current.expectedDate ?? todayYmd())
      setAvatarUrl(current.avatarUrl ?? null)
    }

    void load()
  }, [babyId])

  const handleSave = useCallback(async () => {
    if (!babyId || !name.trim()) {
      void Taro.showToast({ title: '请填写宝宝小名', icon: 'none' })
      return
    }

    setSaving(true)
    try {
      const updated = await updateBabyProfile(babyId, {
        name: name.trim(),
        gender,
        birthDate: mode === 'born' ? birthDate : null,
        expectedDate: mode === 'due' ? expectedDate : null,
        feedingType: feedingType || null,
        allergyInfo: allergyInfo.trim() || null,
        avatarUrl,
      })
      setCurrentBaby({
        id: updated.id,
        name: updated.name,
        gender: updated.gender,
      })
      void Taro.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => {
        void Taro.navigateBack()
      }, 350)
    } finally {
      setSaving(false)
    }
  }, [
    allergyInfo,
    avatarUrl,
    babyId,
    birthDate,
    expectedDate,
    feedingType,
    gender,
    mode,
    name,
    setCurrentBaby,
  ])

  const handleAvatar = useCallback(() => {
    void Taro.showToast({ title: '头像上传稍后接入对象存储', icon: 'none' })
  }, [])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.back} onClick={() => void Taro.navigateBack()}>‹</Text>
        <Text className={styles.title}>编辑宝宝档案</Text>
        <Text className={styles.saveText} onClick={() => void handleSave()}>
          {saving ? '保存中' : '保存'}
        </Text>
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.formCard}>
          <View className={styles.avatarWrap} onClick={handleAvatar}>
            <MediaImage className={styles.avatar} src={avatarUrl || DEFAULT_AVATAR} mode='aspectFill' />
            <MediaImage className={styles.cameraIcon} src='/assets/mine/profile_camera_icon.png' mode='aspectFit' />
          </View>
          <Text className={styles.avatarTip}>点击更换头像</Text>

          <View className={styles.field}>
            <Text className={styles.label}>宝宝小名</Text>
            <Input className={styles.input} value={name} maxlength={32} onInput={(event) => setName(event.detail.value)} />
          </View>

          <Picker
            mode='selector'
            range={GENDER_OPTIONS.map((item) => item.label)}
            value={GENDER_OPTIONS.findIndex((item) => item.value === gender)}
            onChange={(event) => setGender(GENDER_OPTIONS[Number(event.detail.value)]?.value ?? 'undisclosed')}
          >
            <View className={styles.field}>
              <Text className={styles.label}>性别</Text>
              <Text className={styles.valueText}>{GENDER_OPTIONS.find((item) => item.value === gender)?.label}</Text>
            </View>
          </Picker>

          <View className={styles.modeTabs}>
            <View className={`${styles.modeTab} ${mode === 'born' ? styles.modeTabActive : ''}`} onClick={() => setMode('born')}>
              <Text>已出生</Text>
            </View>
            <View className={`${styles.modeTab} ${mode === 'due' ? styles.modeTabActive : ''}`} onClick={() => setMode('due')}>
              <Text>预产期</Text>
            </View>
          </View>

          <Picker
            mode='date'
            value={mode === 'born' ? birthDate : expectedDate}
            onChange={(event) => {
              if (mode === 'born') {
                setBirthDate(event.detail.value)
              } else {
                setExpectedDate(event.detail.value)
              }
            }}
          >
            <View className={styles.field}>
              <Text className={styles.label}>{mode === 'born' ? '出生日期' : '预产期'}</Text>
              <Text className={styles.valueText}>{mode === 'born' ? birthDate : expectedDate}</Text>
            </View>
          </Picker>

          <Picker
            mode='selector'
            range={FEEDING_OPTIONS.map((item) => item.label)}
            value={FEEDING_OPTIONS.findIndex((item) => item.value === feedingType)}
            onChange={(event) => setFeedingType(FEEDING_OPTIONS[Number(event.detail.value)]?.value ?? '')}
          >
            <View className={styles.field}>
              <Text className={styles.label}>喂养方式</Text>
              <Text className={styles.valueText}>
                {FEEDING_OPTIONS.find((item) => item.value === feedingType)?.label ?? '未设置'}
              </Text>
            </View>
          </Picker>

          <View className={styles.fieldColumn}>
            <Text className={styles.label}>过敏史</Text>
            <Input
              className={styles.textInput}
              value={allergyInfo}
              maxlength={100}
              placeholder='如：牛奶蛋白过敏'
              onInput={(event) => setAllergyInfo(event.detail.value)}
            />
          </View>
        </View>

        {!baby ? (
          <Text className={styles.helperText}>若未找到宝宝档案，请返回后重新进入。</Text>
        ) : null}
      </ScrollView>
    </View>
  )
}
