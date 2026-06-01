/**
 * 创建宝宝档案页入口
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import { CREATE_ASSETS } from './constants'
import { CreateProgress } from './components/CreateProgress'
import { ModeEntrySelector } from './components/ModeEntrySelector'
import { CreateStepOne } from './components/CreateStepOne'
import { CreateStepTwo } from './components/CreateStepTwo'
import { useBabyCreate } from './hooks/use-baby-create'
import { getCreateNavLayoutMetrics } from './utils/nav-layout'
import styles from './index.module.scss'

export default function BabyCreatePage() {
  const form = useBabyCreate()
  const navLayout = useMemo(getCreateNavLayoutMetrics, [])

  return (
    <View className={styles.page}>
      <View
        className={styles.nav}
        style={{
          paddingTop: `${navLayout.statusBarPaddingTop}px`,
          paddingRight: `${navLayout.navPaddingRightPx}px`,
        }}
      >
        <Text className={styles.back} onClick={form.handleNavBack}>
          ‹
        </Text>
        <View className={styles.navTitleWrap}>
          <Text className={styles.title}>创建宝宝档案</Text>
          {form.stageChipLabel ? (
            <View
              className={
                form.mode === 'due' ? styles.navStageChipDue : styles.navStageChipBorn
              }
            >
              <Text className={styles.navStageChipText}>{form.stageChipLabel}</Text>
            </View>
          ) : null}
        </View>
        <MediaImage
          className={styles.elephant}
          src={CREATE_ASSETS.elephant}
          mode='aspectFit'
          style={{ right: `${navLayout.elephantRightPx}px` }}
        />
      </View>

      <View className={styles.content}>
        {!form.modeSelected ? (
          <ModeEntrySelector onSelectMode={form.handleSelectMode} />
        ) : (
          <>
            {form.mode === 'born' ? <CreateProgress step={form.step} /> : null}
            {form.step === 1 ? (
              <CreateStepOne
                babyNames={form.babyNames}
                mode={form.mode}
                gender={form.gender}
                selectedYmd={form.selectedYmd}
                isFutureSelected={form.isFutureSelected}
                canGoNext={form.canGoNext}
                submitting={form.submitting}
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
          </>
        )}
      </View>
    </View>
  )
}
