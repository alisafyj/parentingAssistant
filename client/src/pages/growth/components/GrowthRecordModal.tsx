/**
 * 成长页 - 记录弹窗（喂养 / 睡眠 / 生长）
 */
import { Button, Input, Picker, ScrollView, Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { ReactNode } from 'react'
import type { SleepQuality } from '../../../api/growth'
import { FEEDING_TYPE_OPTIONS, GROWTH_ASSETS } from '../constants'
import type {
  FeedingFormState,
  GrowthFormState,
  GrowthInputEvent,
  GrowthModalKey,
  GrowthPickerEvent,
  SleepFormState,
} from '../types'
import styles from '../index.module.scss'
import { DateTimeFields } from './growth-form-fields'

export interface GrowthRecordModalProps {
  modal: Exclude<GrowthModalKey, null>
  feedingForm: FeedingFormState
  sleepForm: SleepFormState
  growthForm: GrowthFormState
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
    title: '记录本次喂养',
    subtitle: '记录奶量、时长或辅食，便于回顾今日摄入',
    tips: ['母乳可填写结束时间自动计算时长', '配方奶建议记录实际喝入量', '辅食可补充食物名称与份量'],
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

export function GrowthRecordModal({
  modal,
  feedingForm,
  sleepForm,
  growthForm,
  onClose,
  onFeedingFormChange,
  onSleepFormChange,
  onGrowthFormChange,
  onSubmitFeeding,
  onSubmitSleep,
  onSubmitGrowth,
}: GrowthRecordModalProps) {
  const meta = MODAL_META[modal]

  return (
    <View className={styles.modalMask} catchMove>
      <View className={styles.modalPanel}>
        <View className={styles.modalHeader}>
          <Text>×</Text>
          <Text className={styles.modalHeaderTitle}>{meta.title}</Text>
          <Text onClick={onClose}>完成</Text>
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
                {FEEDING_TYPE_OPTIONS.map((item) => (
                  <View
                    key={item.type}
                    className={`${styles.typeCard} ${
                      feedingForm.type === item.type ? styles.typeCardActive : ''
                    }`}
                    onClick={() => onFeedingFormChange({ type: item.type })}
                  >
                    <View className={styles.iconSolidClip}>
                      <MediaImage className={styles.iconCircleImg} src={item.icon} mode='aspectFill' />
                    </View>
                    <Text>{item.label}</Text>
                  </View>
                ))}
              </View>
              <DateTimeFields
                title='开始时间'
                date={feedingForm.date}
                time={feedingForm.time}
                onDate={(date) => onFeedingFormChange({ date })}
                onTime={(time) => onFeedingFormChange({ time })}
              />
              {feedingForm.type === 'breast' ? (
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
              ) : null}
              {feedingForm.type === 'formula' ? (
                <Field label='实际喝入量' hint='单位 ml'>
                  <Input
                    type='number'
                    value={feedingForm.amount}
                    placeholder='如 120'
                    onInput={(e: GrowthInputEvent) =>
                      onFeedingFormChange({ amount: e.detail.value })
                    }
                  />
                </Field>
              ) : null}
              {feedingForm.type === 'solid' ? (
                <>
                  <Field label='食物名称'>
                    <Input
                      value={feedingForm.foodName}
                      placeholder='如 米粉糊、南瓜泥'
                      onInput={(e: GrowthInputEvent) =>
                        onFeedingFormChange({ foodName: e.detail.value })
                      }
                    />
                  </Field>
                  <View className={styles.twoFields}>
                    <Field label='勺数'>
                      <Input
                        type='number'
                        value={feedingForm.spoons}
                        placeholder='3'
                        onInput={(e: GrowthInputEvent) =>
                          onFeedingFormChange({ spoons: e.detail.value })
                        }
                      />
                    </Field>
                    <Field label='克数' hint='可选'>
                      <Input
                        type='number'
                        value={feedingForm.grams}
                        placeholder='可选'
                        onInput={(e: GrowthInputEvent) =>
                          onFeedingFormChange({ grams: e.detail.value })
                        }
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
                    <Text>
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
            {modal === 'feeding' ? '保存喂养记录' : modal === 'sleep' ? '保存睡眠记录' : '保存生长数据'}
          </Button>
        </View>
      </View>
    </View>
  )
}
