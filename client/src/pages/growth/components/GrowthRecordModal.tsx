/**
 * 成长页 - 记录弹窗（喂养 / 睡眠 / 生长）
 */
import { Button, Input, Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { MediaImage } from '../../../components/base/MediaImage'
import type { SleepQuality } from '../../../api/growth'
import type { FoodItemView, MealPlanItemView } from '../../../api/nutrition'
import { FEEDING_TYPE_OPTIONS, GROWTH_ASSETS, BREAST_FEED_MODE_OPTIONS } from '../constants'
import { useFeedingFoodLibrary } from '../hooks/use-feeding-food-library'
import { useFeedingTodayPlan } from '../hooks/use-feeding-today-plan'
import { FoodAvatar } from '../solid-food/components/FoodAvatar'
import { parseGramsFromFirstTryAmount } from '../solid-food/utils/solid-food-format'
import type {
  FeedingFormState,
  FeedingModalMode,
  GrowthFormState,
  GrowthInputEvent,
  GrowthModalKey,
  GrowthPickerEvent,
  SleepFormState,
} from '../types'
import styles from '../index.module.scss'
import { CompactAmountInput } from './CompactAmountInput'
import { DateTimeFields } from './growth-form-fields'
import { MlAmountInput } from './MlAmountInput'
import { SolidFoodPickerSheet } from './SolidFoodPickerSheet'

export interface GrowthRecordModalProps {
  modal: Exclude<GrowthModalKey, null>
  feedingModalMode: FeedingModalMode
  feedingForm: FeedingFormState
  sleepForm: SleepFormState
  growthForm: GrowthFormState
  babyId?: string
  solidFoodEligible: boolean
  isGuest: boolean
  onClose: () => void
  onFeedingFormChange: (patch: Partial<FeedingFormState>) => void
  onSleepFormChange: (patch: Partial<SleepFormState>) => void
  onGrowthFormChange: (patch: Partial<GrowthFormState>) => void
  onSubmitFeeding: () => void
  onSubmitSleep: () => void
  onSubmitGrowth: () => void
}

const MODAL_META: Record<
  Exclude<GrowthModalKey, null>,
  { title: string; subtitle: string; tips: string[]; icon: string; accent: string }
> = {
  feeding: {
    title: '记录喂养',
    subtitle: '记录奶量、时长或辅食，便于回顾今日摄入',
    tips: ['母乳可选亲喂或瓶喂', '可从今日辅食计划一键带入', '勺数、克数至少填一项'],
    icon: GROWTH_ASSETS.feedingRecord,
    accent: '#ff8f6b',
  },
  sleep: {
    title: '补录睡眠',
    subtitle: '补充完整入睡与醒来时间，帮助分析睡眠规律',
    tips: ['跨天睡眠请分别选择入睡/醒来日期', '质量标签仅作趋势参考', '补录后会自动计入今日统计'],
    icon: GROWTH_ASSETS.sleepHistory,
    accent: '#6f7cff',
  },
  growth: {
    title: '添加生长数据',
    subtitle: '体重、身长、头围将对照 WHO 曲线计算百分位',
    tips: ['同一天多次测量会覆盖更新', '至少填写一项即可保存', '建议固定测量时间（如晨起）'],
    icon: GROWTH_ASSETS.height,
    accent: '#39c9a7',
  },
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View className={styles.field}>
      <View className={styles.fieldLabelRow}>
        <Text>{label}</Text>
        {hint ? <Text className={styles.fieldHint}>{hint}</Text> : null}
      </View>
      <View className={styles.fieldControl}>{children}</View>
    </View>
  )
}

function TipList({ tips }: { tips: string[] }) {
  return (
    <View className={styles.modalTips}>
      {tips.map((tip) => (
        <View key={tip} className={styles.modalTipItem}>
          <Text className={styles.modalTipDot}>•</Text>
          <Text>{tip}</Text>
        </View>
      ))}
    </View>
  )
}

function applyFoodToForm(
  food: FoodItemView,
  onFeedingFormChange: (patch: Partial<FeedingFormState>) => void,
  extra?: Partial<FeedingFormState>,
): void {
  onFeedingFormChange({
    solidFoodSource: 'library',
    foodItemId: food.id,
    foodName: food.name,
    mealPlanId: null,
    grams: parseGramsFromFirstTryAmount(food.firstTryAmount),
    ...extra,
  })
}

function applyTodayPlanToForm(
  plan: MealPlanItemView,
  onFeedingFormChange: (patch: Partial<FeedingFormState>) => void,
): void {
  onFeedingFormChange({
    type: 'solid',
    solidFoodSource: 'library',
    foodItemId: plan.foodItemId,
    foodName: plan.foodName,
    mealPlanId: plan.status === 'planned' ? plan.id : null,
    grams: plan.amount != null ? String(plan.amount) : '',
    spoons: '',
  })
}

function promptSyncTodayPlan(
  plan: MealPlanItemView,
  onFeedingFormChange: (patch: Partial<FeedingFormState>) => void,
): void {
  void Taro.showModal({
    title: '同步今日计划',
    content: `今日辅食计划为「${plan.foodName}」，是否同步标记为已完成？`,
    confirmText: '同步完成',
    cancelText: '仅记喂养',
    success: (res) => {
      onFeedingFormChange({
        mealPlanId: res.confirm ? plan.id : null,
      })
    },
  })
}

export function GrowthRecordModal({
  modal,
  feedingModalMode,
  feedingForm,
  sleepForm,
  growthForm,
  babyId,
  solidFoodEligible,
  isGuest,
  onClose,
  onFeedingFormChange,
  onSleepFormChange,
  onGrowthFormChange,
  onSubmitFeeding,
  onSubmitSleep,
  onSubmitGrowth,
}: GrowthRecordModalProps) {
  const [solidPickerOpen, setSolidPickerOpen] = useState(false)
  const solidLibraryEnabled =
    solidFoodEligible && modal === 'feeding' && feedingForm.type === 'solid'
  const feedingTypeOptions = useMemo(
    () =>
      solidFoodEligible
        ? FEEDING_TYPE_OPTIONS
        : FEEDING_TYPE_OPTIONS.filter((item) => item.type !== 'solid'),
    [solidFoodEligible],
  )
  const {
    foods,
    recentFoods,
    keyword,
    setKeyword,
    loading: solidFoodLoading,
    reload: reloadSolidFoods,
  } = useFeedingFoodLibrary({
    babyId,
    isGuest,
    enabled: solidLibraryEnabled,
  })
  const { todayPlan, findPendingPlanForFood } = useFeedingTodayPlan({
    babyId,
    isGuest,
    enabled: solidLibraryEnabled,
  })
  const baseMeta = MODAL_META[modal]
  const meta =
    modal === 'feeding'
      ? {
          ...baseMeta,
          title: feedingModalMode === 'backfill' ? '补录喂养' : '记录本次喂养',
          subtitle:
            feedingModalMode === 'backfill'
              ? '补充过去某次喂养，亲喂可跨天填写结束时间'
              : baseMeta.subtitle,
          tips:
            feedingModalMode === 'backfill'
              ? ['可选择任意过去日期', '补录后会计入对应日期的统计', '瓶喂母乳请填写实际 ml']
              : baseMeta.tips,
        }
      : baseMeta

  const showBreastEndDate =
    feedingForm.type === 'breast' &&
    feedingForm.breastMode === 'direct' &&
    feedingModalMode === 'backfill'

  const showAmountField =
    feedingForm.type === 'formula' ||
    (feedingForm.type === 'breast' && feedingForm.breastMode === 'bottle')

  return (
    <View className={styles.modalMask} catchMove>
      <View className={styles.modalPanel}>
        <View className={styles.modalHeader}>
          <Text className={styles.modalCloseBtn} onClick={onClose}>
            ×
          </Text>
          <Text className={styles.modalHeaderTitle}>{meta.title}</Text>
          <Text className={styles.modalDoneBtn} onClick={onClose}>
            完成
          </Text>
        </View>

        <View className={styles.modalHero} style={{ background: `${meta.accent}14` }}>
          <View className={styles.modalHeroIconWrap}>
            <MediaImage className={styles.modalHeroIcon} src={meta.icon} mode='aspectFit' />
          </View>
          <View className={styles.modalHeroText}>
            <Text className={styles.modalHeroTitle}>{meta.subtitle}</Text>
            <TipList tips={meta.tips} />
          </View>
        </View>

        <ScrollView className={styles.modalScroll} scrollY enhanced showScrollbar={false}>
          {modal === 'feeding' ? (
            <View className={styles.formBody}>
              <Text className={styles.formSectionTitle}>喂养类型</Text>
              <View className={styles.typeGrid}>
                {feedingTypeOptions.map((item) => (
                  <View
                    key={item.type}
                    className={`${styles.typeCard} ${
                      feedingForm.type === item.type ? styles.typeCardActive : ''
                    }`}
                    onClick={() => {
                      if (item.type === 'solid') {
                        onFeedingFormChange({
                          type: 'solid',
                          solidFoodSource: 'library',
                          foodItemId: null,
                          mealPlanId: null,
                          foodName: '',
                          spoons: '',
                          grams: '',
                        })
                        setSolidPickerOpen(true)
                        return
                      }
                      onFeedingFormChange({ type: item.type })
                    }}
                  >
                    <View className={styles.iconSolidClip}>
                      <MediaImage className={styles.iconCircleImg} src={item.icon} mode='aspectFill' />
                    </View>
                    <Text>{item.label}</Text>
                  </View>
                ))}
              </View>
              {feedingForm.type === 'breast' ? (
                <>
                  <Text className={styles.formSectionTitle}>喂养方式</Text>
                  <View className={styles.feedingModeRow}>
                    {BREAST_FEED_MODE_OPTIONS.map((item) => (
                      <View
                        key={item.mode}
                        className={`${styles.feedingModeChip} ${
                          feedingForm.breastMode === item.mode ? styles.feedingModeChipActive : ''
                        }`}
                        onClick={() => onFeedingFormChange({ breastMode: item.mode })}
                      >
                        <Text>{item.label}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
              <DateTimeFields
                title={feedingModalMode === 'backfill' ? '喂养时间' : '开始时间'}
                date={feedingForm.date}
                time={feedingForm.time}
                onDate={(date) =>
                  onFeedingFormChange({
                    date,
                    endDate: feedingForm.breastMode === 'direct' ? date : feedingForm.endDate,
                  })
                }
                onTime={(time) => onFeedingFormChange({ time })}
              />
              {feedingForm.type === 'breast' && feedingForm.breastMode === 'direct' ? (
                <>
                  {showBreastEndDate ? (
                    <DateTimeFields
                      title='结束时间'
                      date={feedingForm.endDate}
                      time={feedingForm.endTime}
                      onDate={(endDate) => onFeedingFormChange({ endDate })}
                      onTime={(endTime) => onFeedingFormChange({ endTime })}
                    />
                  ) : (
                    <Field label='结束时间' hint='用于估算亲喂时长'>
                      <Picker
                        mode='time'
                        value={feedingForm.endTime}
                        onChange={(e: GrowthPickerEvent) =>
                          onFeedingFormChange({ endTime: String(e.detail.value) })
                        }
                      >
                        <Text className={styles.pickerText}>{feedingForm.endTime}</Text>
                      </Picker>
                    </Field>
                  )}
                </>
              ) : null}
              {showAmountField ? (
                <Field
                  label={feedingForm.type === 'breast' ? '瓶喂母乳量' : '实际喝入量'}
                  hint='单位 ml'
                >
                  <MlAmountInput
                    value={feedingForm.amount}
                    placeholder='120'
                    onChange={(amount) => onFeedingFormChange({ amount })}
                  />
                </Field>
              ) : null}
              {feedingForm.type === 'solid' ? (
                <>
                  {todayPlan && todayPlan.status === 'planned' ? (
                    <View
                      className={styles.todayPlanBanner}
                      onClick={() => applyTodayPlanToForm(todayPlan, onFeedingFormChange)}
                    >
                      <View className={styles.todayPlanBannerText}>
                        <Text className={styles.todayPlanBannerTitle}>今日辅食计划</Text>
                        <Text className={styles.todayPlanBannerFood}>{todayPlan.foodName}</Text>
                        {todayPlan.amount != null ? (
                          <Text className={styles.todayPlanBannerMeta}>
                            建议 {todayPlan.amount}g · 点击一键带入
                          </Text>
                        ) : (
                          <Text className={styles.todayPlanBannerMeta}>点击一键带入</Text>
                        )}
                      </View>
                      <Text className={styles.todayPlanBannerAction}>带入 ›</Text>
                    </View>
                  ) : null}
                  {feedingForm.mealPlanId ? (
                    <View className={styles.todayPlanSyncedHint}>
                      <Text>已关联今日计划，保存后将同步打卡</Text>
                    </View>
                  ) : null}
                  {feedingForm.solidFoodSource === 'custom' ? (
                    <Field label='食物名称' hint='不在库内时手动填写'>
                      <Input
                        value={feedingForm.foodName}
                        placeholder='如 外婆做的肉泥'
                        onInput={(e: GrowthInputEvent) =>
                          onFeedingFormChange({
                            foodName: e.detail.value,
                            foodItemId: null,
                          })
                        }
                      />
                      <View
                        className={styles.solidFoodSwitchLink}
                        onClick={() => {
                          onFeedingFormChange({ solidFoodSource: 'library' })
                          setSolidPickerOpen(true)
                        }}
                      >
                        <Text>改从食物库选择 ›</Text>
                      </View>
                    </Field>
                  ) : (
                    <Field label='选择食物' hint='与辅食计划共用食物库'>
                      {feedingForm.foodName ? (
                        <View
                          className={styles.solidFoodSelectedRow}
                          onClick={() => setSolidPickerOpen(true)}
                        >
                          <FoodAvatar name={feedingForm.foodName} size='sm' />
                          <Text className={styles.solidFoodSelectedName}>{feedingForm.foodName}</Text>
                          <Text className={styles.solidFoodSelectedAction}>更换</Text>
                        </View>
                      ) : (
                        <View
                          className={styles.solidFoodPickTrigger}
                          onClick={() => setSolidPickerOpen(true)}
                        >
                          <Text>从食物库选择 ›</Text>
                        </View>
                      )}
                    </Field>
                  )}
                  <View className={styles.twoFields}>
                    <Field label='勺数' hint='二选一'>
                      <CompactAmountInput
                        value={feedingForm.spoons}
                        placeholder='3'
                        unit='勺'
                        maxlength={3}
                        onChange={(spoons) => onFeedingFormChange({ spoons })}
                      />
                    </Field>
                    <Field label='克数' hint='二选一'>
                      <CompactAmountInput
                        value={feedingForm.grams}
                        placeholder='15'
                        unit='g'
                        maxlength={4}
                        onChange={(grams) => onFeedingFormChange({ grams })}
                      />
                    </Field>
                  </View>
                </>
              ) : null}
              <Field label='备注' hint='可选'>
                <Input
                  value={feedingForm.note}
                  placeholder='如 左侧、吐奶少量'
                  onInput={(e: GrowthInputEvent) =>
                    onFeedingFormChange({ note: e.detail.value })
                  }
                />
              </Field>
            </View>
          ) : null}

          {modal === 'sleep' ? (
            <View className={styles.formBody}>
              <View className={styles.sleepDurationPreview}>
                <Text className={styles.sleepDurationLabel}>预计睡眠时长</Text>
                <Text className={styles.sleepDurationValue}>保存后自动计算</Text>
              </View>
              <DateTimeFields
                title='入睡时间'
                date={sleepForm.startDate}
                time={sleepForm.startTime}
                onDate={(startDate) => onSleepFormChange({ startDate })}
                onTime={(startTime) => onSleepFormChange({ startTime })}
              />
              <DateTimeFields
                title='醒来时间'
                date={sleepForm.endDate}
                time={sleepForm.endTime}
                onDate={(endDate) => onSleepFormChange({ endDate })}
                onTime={(endTime) => onSleepFormChange({ endTime })}
              />
              <Text className={styles.formSectionTitle}>睡眠质量</Text>
              <View className={styles.qualityRow}>
                {(['good', 'average', 'poor'] as SleepQuality[]).map((quality) => (
                  <View
                    key={quality}
                    className={`${styles.qualityChip} ${
                      sleepForm.quality === quality ? styles.qualityActive : ''
                    }`}
                    onClick={() => onSleepFormChange({ quality })}
                  >
                    <Text className={styles.qualityChipText}>
                      {quality === 'good' ? '😴 安稳' : quality === 'average' ? '😐 一般' : '😣 易醒'}
                    </Text>
                  </View>
                ))}
              </View>
              <Field label='备注' hint='可选'>
                <Input
                  value={sleepForm.note}
                  placeholder='如 夜醒 2 次、需抱睡'
                  onInput={(e: GrowthInputEvent) =>
                    onSleepFormChange({ note: e.detail.value })
                  }
                />
              </Field>
            </View>
          ) : null}

          {modal === 'growth' ? (
            <View className={styles.formBody}>
              <Field label='测量日期'>
                <Picker
                  mode='date'
                  value={growthForm.recordDate}
                  onChange={(e: GrowthPickerEvent) =>
                    onGrowthFormChange({ recordDate: String(e.detail.value) })
                  }
                >
                  <Text className={styles.pickerText}>{growthForm.recordDate}</Text>
                </Picker>
              </Field>
              <Text className={styles.formSectionTitle}>测量数据（至少填一项）</Text>
              <View className={styles.growthMetricCards}>
                <View className={styles.growthMetricCard}>
                  <MediaImage src={GROWTH_ASSETS.weight} mode='aspectFit' />
                  <Field label='体重 kg'>
                    <Input
                      type='digit'
                      value={growthForm.weightKg}
                      placeholder='6.5'
                      onInput={(e: GrowthInputEvent) =>
                        onGrowthFormChange({ weightKg: e.detail.value })
                      }
                    />
                  </Field>
                </View>
                <View className={styles.growthMetricCard}>
                  <MediaImage src={GROWTH_ASSETS.height} mode='aspectFit' />
                  <Field label='身长 cm'>
                    <Input
                      type='digit'
                      value={growthForm.heightCm}
                      placeholder='62.0'
                      onInput={(e: GrowthInputEvent) =>
                        onGrowthFormChange({ heightCm: e.detail.value })
                      }
                    />
                  </Field>
                </View>
              </View>
              <Field label='头围 cm'>
                <Input
                  type='digit'
                  value={growthForm.headCircumCm}
                  placeholder='40.5'
                  onInput={(e: GrowthInputEvent) =>
                    onGrowthFormChange({ headCircumCm: e.detail.value })
                  }
                />
              </Field>
              <Field label='备注' hint='可选'>
                <Input
                  value={growthForm.note}
                  placeholder='如 社区医院体检、裸重'
                  onInput={(e: GrowthInputEvent) =>
                    onGrowthFormChange({ note: e.detail.value })
                  }
                />
              </Field>
            </View>
          ) : null}
        </ScrollView>

        <View className={styles.modalFooter}>
          <Button
            className={styles.saveButton}
            onClick={() => {
              if (modal === 'feeding') {
                void onSubmitFeeding()
                return
              }
              if (modal === 'sleep') {
                void onSubmitSleep()
                return
              }
              void onSubmitGrowth()
            }}
          >
            {modal === 'feeding'
              ? feedingModalMode === 'backfill'
                ? '保存补录'
                : '保存喂养记录'
              : modal === 'sleep'
                ? '保存睡眠记录'
                : '保存生长数据'}
          </Button>
        </View>
      </View>

      <SolidFoodPickerSheet
        open={solidPickerOpen}
        keyword={keyword}
        foods={foods}
        recentFoods={recentFoods}
        loading={solidFoodLoading}
        onKeywordChange={setKeyword}
        onSearch={() => void reloadSolidFoods()}
        onSelect={(food) => {
          applyFoodToForm(food, onFeedingFormChange)
          setSolidPickerOpen(false)
          const pending = findPendingPlanForFood(food.id, food.name)
          if (pending) {
            promptSyncTodayPlan(pending, onFeedingFormChange)
          }
        }}
        onCustom={() => {
          onFeedingFormChange({
            solidFoodSource: 'custom',
            foodItemId: null,
            foodName: '',
          })
          setSolidPickerOpen(false)
        }}
        onClose={() => setSolidPickerOpen(false)}
      />
    </View>
  )
}
