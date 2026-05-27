/**
 * 辅食计划互动照片半屏：选图、预览、备注与上传。
 */
import { Image, ScrollView, Text, Textarea, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { MediaImage } from '../../../../components/base/MediaImage'
import styles from '../index.module.scss'
import { FoodAvatar } from './FoodAvatar'

const PHOTO_TIP_KEY = 'solid_food_photo_tip_seen'

export interface PlanPhotoTarget {
  planId: string
  foodName: string
  photoUrl: string | null
  photoNote: string | null
}

export interface PlanPhotoSheetProps {
  target: PlanPhotoTarget | null
  open: boolean
  submitting: boolean
  onClose: () => void
  onSubmit: (payload: { filePath: string; note?: string }) => Promise<void>
  onDelete: () => Promise<void>
}

export function PlanPhotoSheet({
  target,
  open,
  submitting,
  onClose,
  onSubmit,
  onDelete,
}: PlanPhotoSheetProps) {
  const [localPath, setLocalPath] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open || !target) {
      return
    }
    setLocalPath('')
    setNote(target.photoNote ?? '')
  }, [open, target])

  useEffect(() => {
    if (!open) {
      return
    }
    const seen = Taro.getStorageSync(PHOTO_TIP_KEY)
    if (seen) {
      return
    }
    void Taro.showModal({
      title: '照片仅家庭可见',
      content: '照片保存在宝宝档案中，用于家庭记录，不会用于 AI 诊断或公开分享。',
      showCancel: false,
      confirmText: '知道了',
      success: () => {
        Taro.setStorageSync(PHOTO_TIP_KEY, '1')
      },
    })
  }, [open])

  if (!open || !target) {
    return null
  }

  const previewSrc = localPath || target.photoUrl || ''

  async function handleChooseImage(): Promise<void> {
    if (submitting) {
      return
    }
    try {
      const result = await Taro.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
      })
      const path = result.tempFiles[0]?.tempFilePath
      if (path) {
        setLocalPath(path)
      }
    } catch {
      /* 用户取消 */
    }
  }

  async function handleSubmit(): Promise<void> {
    if (submitting) {
      return
    }
    if (!localPath) {
      void Taro.showToast({ title: '请先选择一张照片', icon: 'none' })
      return
    }
    await onSubmit({
      filePath: localPath,
      note: note.trim() || undefined,
    })
  }

  async function handleDelete(): Promise<void> {
    if (submitting || !target?.photoUrl) {
      return
    }
    const confirmed = await Taro.showModal({
      title: '删除照片',
      content: '删除后无法恢复，确定删除吗？',
    })
    if (!confirmed.confirm) {
      return
    }
    await onDelete()
  }

  function handlePreview(): void {
    if (!previewSrc) {
      return
    }
    void Taro.previewImage({ urls: [previewSrc], current: previewSrc })
  }

  return (
    <View className={`${styles.drawerMask} ${styles.logTrialMask}`} catchMove onClick={onClose}>
      <View
        className={`${styles.drawer} ${styles.logTrialDrawer}`}
        catchMove
        onClick={(event) => event.stopPropagation()}
      >
        <View className={styles.drawerHandle} />
        <View className={styles.drawerHeader}>
          <View>
            <Text className={styles.drawerTitle}>拍照记录互动</Text>
            <Text className={styles.drawerSub}>记录宝宝进食瞬间，可与打卡分开保存</Text>
          </View>
          <View className={styles.drawerClose} onClick={onClose}>
            <Text>×</Text>
          </View>
        </View>

        <ScrollView scrollY className={styles.logTrialScroll} enhanced showScrollbar={false}>
          <View className={styles.logTrialFoodRow}>
            <FoodAvatar name={target.foodName} size='md' />
            <Text className={styles.logTrialFoodName}>{target.foodName}</Text>
          </View>

          <View className={styles.planPhotoPreviewWrap} onClick={handlePreview}>
            {previewSrc ? (
              localPath ? (
                <Image
                  className={styles.planPhotoPreview}
                  src={localPath}
                  mode='aspectFill'
                />
              ) : (
                <MediaImage
                  className={styles.planPhotoPreview}
                  src={previewSrc}
                  mode='aspectFill'
                />
              )
            ) : (
              <View className={styles.planPhotoPlaceholder}>
                <Text className={styles.planPhotoPlaceholderIcon}>📷</Text>
                <Text className={styles.planPhotoPlaceholderText}>选择或拍摄一张照片</Text>
              </View>
            )}
          </View>

          <View className={styles.planPhotoActions}>
            <View className={styles.planPhotoPickBtn} onClick={() => void handleChooseImage()}>
              <Text>{previewSrc ? '更换照片' : '拍照 / 相册'}</Text>
            </View>
            {target.photoUrl && !localPath ? (
              <View className={styles.planPhotoDeleteBtn} onClick={() => void handleDelete()}>
                <Text>删除照片</Text>
              </View>
            ) : null}
          </View>

          <Text className={styles.logTrialLabel}>备注（选填）</Text>
          <Textarea
            className={styles.logTrialTextarea}
            value={note}
            maxlength={200}
            placeholder='记录宝宝的小表情或进食情况'
            onInput={(event) => setNote(event.detail.value)}
          />
        </ScrollView>

        <View className={styles.logTrialFooter}>
          <View className={styles.logTrialCancelBtn} onClick={onClose}>
            <Text>取消</Text>
          </View>
          <View
            className={`${styles.logTrialSubmitBtn} ${submitting ? styles.logTrialSubmitDisabled : ''}`}
            onClick={() => void handleSubmit()}
          >
            <Text>{submitting ? '保存中…' : localPath ? '保存照片' : '请先选图'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
