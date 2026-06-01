/**
 * 宝宝档案编辑：数据加载、头像上传与保存
 */
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import { getBabyWeekAge } from '../../../../api/auth'
import {
  getBabyProfile,
  updateBabyProfile,
  uploadBabyAvatar,
  type BabyFeedingType,
  type BabyGender,
  type BabyProfileView,
} from '../../../../api/baby'
import { useAppContext } from '../../../../context/AppContext'
import { DEFAULT_DUE_BABY_NAME } from '../../../../constants/baby-default-names'
import { emitBabyProfileChanged } from '../../../../utils/baby-profile-changed'
import { todayYmd } from '../constants'

export function useBabyEdit(babyId: string | undefined) {
  const { setCurrentBaby } = useAppContext()
  const [baby, setBaby] = useState<BabyProfileView | null>(null)
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [gender, setGender] = useState<BabyGender>('undisclosed')
  const [mode, setMode] = useState<'born' | 'due'>('born')
  const [birthDate, setBirthDate] = useState(todayYmd())
  const [expectedDate, setExpectedDate] = useState(todayYmd())
  const [feedingType, setFeedingType] = useState<BabyFeedingType>('breast')
  const [allergyInfo, setAllergyInfo] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  useEffect(() => {
    async function load() {
      if (!babyId) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const profile = await getBabyProfile(babyId)
        setBaby(profile)
        setName(profile.name)
        setGender(profile.gender)
        setMode(profile.birthDate ? 'born' : 'due')
        setBirthDate(profile.birthDate ?? todayYmd())
        setExpectedDate(profile.expectedDate ?? todayYmd())
        setFeedingType(profile.feedingType ?? 'breast')
        setAllergyInfo(profile.allergyInfo ?? '')
        setAvatarUrl(profile.avatarUrl ?? null)
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [babyId])

  const handleSave = useCallback(async () => {
    if (!babyId) {
      return
    }

    const trimmedName = name.trim()
    if (mode === 'born' && !trimmedName) {
      void Taro.showToast({ title: '请填写宝宝小名', icon: 'none' })
      return
    }

    const finalName =
      mode === 'due' ? trimmedName || DEFAULT_DUE_BABY_NAME : trimmedName

    setSaving(true)
    try {
      const updated = await updateBabyProfile(babyId, {
        name: finalName,
        gender,
        birthDate: mode === 'born' ? birthDate : null,
        expectedDate:
          mode === 'due' ? expectedDate : baby?.expectedDate ?? null,
        avatarUrl,
        // 孕期不更新喂养/过敏，与创建建档规则一致
        ...(mode === 'born'
          ? {
              feedingType,
              allergyInfo: allergyInfo.trim() || null,
            }
          : {}),
      })
      const nextMode = updated.profileMode ?? (mode === 'born' ? 'born' : 'due')
      const weekAge = updated.birthDate ? await getBabyWeekAge(updated.id) : null
      setCurrentBaby({
        id: updated.id,
        name: updated.name,
        gender: updated.gender,
        profileMode: nextMode,
        expectedDate: updated.expectedDate ?? null,
        daysUntilDue: updated.daysUntilDue ?? null,
        pregnancyWeek: updated.pregnancyWeek ?? null,
        dueAgeLabel: updated.dueAgeLabel ?? null,
        weekNumber: weekAge?.weekNumber,
        dayInWeek: weekAge?.dayInWeek,
        daysSinceBirth: weekAge?.daysSinceBirth,
      })
      emitBabyProfileChanged({ babyId: updated.id, profileMode: nextMode })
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

  const handleAvatar = useCallback(async () => {
    if (!babyId || uploadingAvatar) {
      return
    }

    try {
      const pick = await Taro.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
      })
      const tempPath = pick.tempFiles[0]?.tempFilePath
      if (!tempPath) {
        return
      }

      setUploadingAvatar(true)
      void Taro.showLoading({ title: '上传中…', mask: true })
      const { url } = await uploadBabyAvatar(babyId, tempPath)
      setAvatarUrl(url)
      void Taro.showToast({ title: '头像已更新', icon: 'success' })
    } catch (err) {
      if (err instanceof Error && err.message.includes('cancel')) {
        return
      }
      /* 其余错误由 uploadFile / request 统一 Toast */
    } finally {
      void Taro.hideLoading()
      setUploadingAvatar(false)
    }
  }, [babyId, uploadingAvatar])

  const handleGoBirthTransition = useCallback(() => {
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/prenatal/birth-transition/index?babyId=${babyId}`,
    })
  }, [babyId])

  return {
    baby,
    loading,
    isDueMode: mode === 'due',
    name,
    setName,
    gender,
    setGender,
    mode,
    setMode,
    birthDate,
    setBirthDate,
    expectedDate,
    setExpectedDate,
    feedingType,
    setFeedingType,
    allergyInfo,
    setAllergyInfo,
    avatarUrl,
    saving,
    uploadingAvatar,
    handleSave,
    handleAvatar,
    handleGoBirthTransition,
  }
}
