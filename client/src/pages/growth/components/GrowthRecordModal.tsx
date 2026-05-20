/**
 * 成长页 - 记录弹窗（喂养 / 睡眠 / 生长）
 */
import { Button, Image, Input, Picker, Text, View } from '@tarojs/components'
import type { ReactNode } from 'react'
import type { SleepQuality } from '../../../api/growth'
import { FEEDING_TYPE_OPTIONS } from '../constants'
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className={styles.field}>
      <Text>{label}</Text>
      <View className={styles.fieldControl}>{children}</View>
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
  return (
    <View className={styles.modalMask} catchMove>
      <View className={styles.modalPanel}>
        <View className={styles.modalHeader}>
          <Text>
            {modal === 'feeding'
              ? '记录本次喂养'
              : modal === 'sleep'
                ? '补录睡眠'
                : '添加生长数据'}
          </Text>
          <Text onClick={onClose}>×</Text>
        </View>
        {modal === 'feeding' ? (
          <View className={styles.formBody}>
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
                    <Image className={styles.iconCircleImg} src={item.icon} mode='aspectFill' />
                  </View>
                  <Text>{item.label}</Text>
                </View>
              ))}
            </View>
            <DateTimeFields
              date={feedingForm.date}
              time={feedingForm.time}
              onDate={(date) => onFeedingFormChange({ date })}
              onTime={(time) => onFeedingFormChange({ time })}
            />
            {feedingForm.type === 'breast' ? (
              <Field label='结束时间'>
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
              <Field label='实际喝入量 (ml)'>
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
                <Field label='食物名'>
                  <Input
                    value={feedingForm.foodName}
                    placeholder='如 米粉糊'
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
                  <Field label='克数'>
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
            <Field label='备注'>
              <Input
                value={feedingForm.note}
                placeholder='可选'
                onInput={(e: GrowthInputEvent) =>
                  onFeedingFormChange({ note: e.detail.value })
                }
              />
            </Field>
            <Button className={styles.saveButton} onClick={() => void onSubmitFeeding()}>
              保存记录
            </Button>
          </View>
        ) : null}
        {modal === 'sleep' ? (
          <View className={styles.formBody}>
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
            <View className={styles.qualityRow}>
              {(['good', 'average', 'poor'] as SleepQuality[]).map((quality) => (
                <Text
                  key={quality}
                  className={sleepForm.quality === quality ? styles.qualityActive : ''}
                  onClick={() => onSleepFormChange({ quality })}
                >
                  {quality === 'good' ? '安稳' : quality === 'average' ? '一般' : '易醒'}
                </Text>
              ))}
            </View>
            <Field label='备注'>
              <Input
                value={sleepForm.note}
                placeholder='可选'
                onInput={(e: GrowthInputEvent) =>
                  onSleepFormChange({ note: e.detail.value })
                }
              />
            </Field>
            <Button className={styles.saveButton} onClick={() => void onSubmitSleep()}>
              保存睡眠
            </Button>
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
            <View className={styles.twoFields}>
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
            <Field label='备注'>
              <Input
                value={growthForm.note}
                placeholder='可选'
                onInput={(e: GrowthInputEvent) =>
                  onGrowthFormChange({ note: e.detail.value })
                }
              />
            </Field>
            <Button className={styles.saveButton} onClick={() => void onSubmitGrowth()}>
              保存数据
            </Button>
          </View>
        ) : null}
      </View>
    </View>
  )
}
