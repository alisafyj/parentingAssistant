/**
 * 创建宝宝档案页入口
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import { CREATE_ASSETS } from './constants'
import { CreateProgress } from './components/CreateProgress'
import { CreateStepOne } from './components/CreateStepOne'
import { CreateStepTwo } from './components/CreateStepTwo'
import { useBabyCreate } from './hooks/use-baby-create'
import styles from './index.module.scss'

function getSystemStatusBarHeight(): number {
  try {
    return Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    return 0
  }
}

export default function BabyCreatePage() {
  const form = useBabyCreate()
  const statusBarHeight = useMemo(getSystemStatusBarHeight, [])

  return (
    <View className={styles.page}>
      <View className={styles.nav} style={{ paddingTop: `${statusBarHeight}px` }}>
        <Text
          className={styles.back}
          onClick={() => {
            void Taro.navigateBack()
          }}
        >
          ‹
        </Text>
        <Text className={styles.title}>创建宝宝档案</Text>
        <MediaImage className={styles.elephant} src={CREATE_ASSETS.elephant} mode='aspectFit' />
      </View>

      <View className={styles.content}>
        <CreateProgress step={form.step} />
        {form.step === 1 ? (
          <CreateStepOne
            babyNames={form.babyNames}
            mode={form.mode}
            gender={form.gender}
            selectedYmd={form.selectedYmd}
            isFutureSelected={form.isFutureSelected}
            canGoNext={form.canGoNext}
            cells={form.cells}
            calendarMonth={form.calendarMonth}
            onUpdateName={form.updateBabyName}
            onAddBaby={form.handleAddBaby}
            onModeChange={form.handleModeChange}
            onSelectDate={(cell) => void form.handleSelectDate(cell)}
            onCalendarMonthChange={form.setCalendarMonth}
            onGenderChange={form.setGender}
            onNext={form.goNext}
          />
        ) : (
          <CreateStepTwo
            feedingType={form.feedingType}
            allergyInfo={form.allergyInfo}
            submitting={form.submitting}
            onFeedingChange={form.setFeedingType}
            onAllergyChange={form.setAllergyInfo}
            onBack={() => form.setStep(1)}
            onSubmit={() => void form.submit()}
          />
        )}
      </View>
    </View>
  )
}
