/**
 * 我的-宝宝档案编辑页。
 */
import { Input, Picker, ScrollView, Text, Textarea, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import {
  DEFAULT_AVATAR,
  FEEDING_OPTIONS,
  GENDER_OPTIONS,
  getHeaderPaddingTop,
  MAX_ALLERGY_LENGTH,
} from './constants'
import { useBabyEdit } from './hooks/use-baby-edit'
import styles from './index.module.scss'

export default function BabyEditPage() {
  const { currentBaby, fontScale } = useAppContext()
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const babyId = Taro.getCurrentInstance().router?.params?.babyId ?? currentBaby?.id
  const form = useBabyEdit(babyId)

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.back} onClick={() => void Taro.navigateBack()}>‹</Text>
        <Text className={styles.title}>编辑宝宝档案</Text>
        <Text
          className={`${styles.saveText} ${form.saving ? styles.saveTextDisabled : ''}`}
          onClick={() => void form.handleSave()}
        >
          {form.saving ? '保存中' : '保存'}
        </Text>
      </View>

      <ScrollView
        className={styles.contentScroll}
        scrollY
        enhanced
        showScrollbar={false}
        scrollWithAnimation
      >
        <View className={styles.scrollInner}>
          <View className={styles.formCard}>
            <View
              className={`${styles.avatarWrap} ${form.uploadingAvatar ? styles.avatarWrapDisabled : ''}`}
              onClick={() => void form.handleAvatar()}
            >
              <MediaImage
                className={styles.avatar}
                src={form.avatarUrl || DEFAULT_AVATAR}
                mode='aspectFill'
              />
              <MediaImage
                className={styles.cameraIcon}
                src='/assets/mine/profile_camera_icon.png'
                mode='aspectFit'
              />
            </View>
            <Text className={styles.avatarTip}>
              {form.uploadingAvatar ? '上传中…' : '点击更换头像'}
            </Text>

            <View className={styles.field}>
              <Text className={styles.label}>宝宝小名</Text>
              <Input
                className={styles.input}
                value={form.name}
                maxlength={32}
                onInput={(event) => form.setName(event.detail.value)}
              />
            </View>

            <Picker
              mode='selector'
              range={GENDER_OPTIONS.map((item) => item.label)}
              value={GENDER_OPTIONS.findIndex((item) => item.value === form.gender)}
              onChange={(event) =>
                form.setGender(GENDER_OPTIONS[Number(event.detail.value)]?.value ?? 'undisclosed')
              }
            >
              <View className={styles.field}>
                <Text className={styles.label}>性别</Text>
                <Text className={styles.valueText}>
                  {GENDER_OPTIONS.find((item) => item.value === form.gender)?.label}
                </Text>
              </View>
            </Picker>

            <View className={styles.modeTabs}>
              <View
                className={`${styles.modeTab} ${form.mode === 'born' ? styles.modeTabActive : ''}`}
                onClick={() => form.setMode('born')}
              >
                <Text>已出生</Text>
              </View>
              <View
                className={`${styles.modeTab} ${form.mode === 'due' ? styles.modeTabActive : ''}`}
                onClick={() => form.setMode('due')}
              >
                <Text>预产期</Text>
              </View>
            </View>

            <Picker
              mode='date'
              value={form.mode === 'born' ? form.birthDate : form.expectedDate}
              onChange={(event) => {
                if (form.mode === 'born') {
                  form.setBirthDate(event.detail.value)
                } else {
                  form.setExpectedDate(event.detail.value)
                }
              }}
            >
              <View className={styles.field}>
                <Text className={styles.label}>{form.mode === 'born' ? '出生日期' : '预产期'}</Text>
                <Text className={styles.valueText}>
                  {form.mode === 'born' ? form.birthDate : form.expectedDate}
                </Text>
              </View>
            </Picker>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>喂养方式</Text>
              <View className={styles.feedingList}>
                {FEEDING_OPTIONS.map((item) => (
                  <View
                    key={item.value}
                    className={
                      form.feedingType === item.value
                        ? styles.feedingCardActive
                        : styles.feedingCard
                    }
                    onClick={() => form.setFeedingType(item.value)}
                  >
                    <MediaImage className={styles.feedingIcon} src={item.icon} mode='aspectFit' />
                    <Text className={styles.feedingLabel}>{item.label}</Text>
                    <View className={styles.radioOuter}>
                      {form.feedingType === item.value ? (
                        <View className={styles.radioInner} />
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>过敏史</Text>
              <View className={styles.textareaWrap}>
                <Textarea
                  className={styles.textarea}
                  value={form.allergyInfo}
                  maxlength={MAX_ALLERGY_LENGTH}
                  placeholder='如：牛奶蛋白过敏（选填）'
                  placeholderClass={styles.textareaPlaceholder}
                  adjustPosition
                  cursorSpacing={48}
                  showConfirmBar
                  onInput={(event) =>
                    form.setAllergyInfo(event.detail.value.slice(0, MAX_ALLERGY_LENGTH))
                  }
                />
                <Text className={styles.counter}>
                  {form.allergyInfo.length}/{MAX_ALLERGY_LENGTH}
                </Text>
              </View>
            </View>
          </View>

          {form.loading ? (
            <Text className={styles.helperText}>正在加载档案…</Text>
          ) : null}
          {!form.loading && !form.baby ? (
            <Text className={styles.helperText}>若未找到宝宝档案，请返回后重新进入。</Text>
          ) : null}

          <View className={styles.scrollBottomSpacer} />
        </View>
      </ScrollView>
    </View>
  )
}
