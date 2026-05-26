/**
 * 创建宝宝 Step2：喂养方式、过敏史
 */
import { Text, Textarea, View } from '@tarojs/components'
import { MediaImage } from '../../../../components/base/MediaImage'
import type { BabyFeedingType } from '../../../../api/baby'
import { FEEDING_OPTIONS, MAX_ALLERGY_LENGTH } from '../constants'
import styles from '../index.module.scss'

export interface CreateStepTwoProps {
  feedingType: BabyFeedingType
  allergyInfo: string
  submitting: boolean
  onFeedingChange: (type: BabyFeedingType) => void
  onAllergyChange: (value: string) => void
  onBack: () => void
  onSubmit: () => void
}

export function CreateStepTwo({
  feedingType,
  allergyInfo,
  submitting,
  onFeedingChange,
  onAllergyChange,
  onBack,
  onSubmit,
}: CreateStepTwoProps) {
  return (
    <>
      <View className={styles.card}>
        <View className={styles.cardTitleRow}>
          <Text className={styles.cardTitleIcon}>♙</Text>
          <Text className={styles.cardTitle}>喂养方式</Text>
        </View>
        <View className={styles.feedingList}>
          {FEEDING_OPTIONS.map((item) => (
            <View
              key={item.value}
              className={
                feedingType === item.value ? styles.feedingCardActive : styles.feedingCard
              }
              onClick={() => onFeedingChange(item.value)}
            >
              <MediaImage className={styles.feedingIcon} src={item.icon} mode='aspectFit' />
              <Text className={styles.feedingLabel}>{item.label}</Text>
              <View className={styles.radioOuter}>
                {feedingType === item.value ? <View className={styles.radioInner} /> : null}
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className={styles.card}>
        <View className={styles.cardTitleRow}>
          <Text className={styles.cardTitleIcon}>ⓘ</Text>
          <Text className={styles.cardTitle}>过敏史</Text>
        </View>
        <View className={styles.textareaWrap}>
          <Textarea
            className={styles.textarea}
            value={allergyInfo}
            maxlength={MAX_ALLERGY_LENGTH}
            placeholder='如：牛奶蛋白过敏'
            placeholderClass={styles.inputPlaceholder}
            onInput={(e) => onAllergyChange(e.detail.value.slice(0, MAX_ALLERGY_LENGTH))}
          />
          <Text className={styles.counter}>
            {allergyInfo.length}/{MAX_ALLERGY_LENGTH}
          </Text>
        </View>
      </View>

      <View className={styles.optionalTip}>
        <Text className={styles.optionalIcon}>ⓘ</Text>
        <Text>以上信息为选填，可稍后在设置中完善</Text>
      </View>

      <View className={styles.bottomActions}>
        <View className={styles.secondaryButton} onClick={onBack}>
          <Text>上一步</Text>
        </View>
        <View className={styles.finishButton} onClick={() => void onSubmit()}>
          <Text>{submitting ? '创建中...' : '已完成，开始体验'}</Text>
        </View>
      </View>
    </>
  )
}
