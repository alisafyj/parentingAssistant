/**
 * 成长页表单 - 日期时间选择块
 */
import { Picker, Text, View } from '@tarojs/components'
import type { ReactNode } from 'react'
import type { GrowthPickerEvent } from '../types'
import styles from '../index.module.scss'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className={styles.field}>
      <Text>{label}</Text>
      <View className={styles.fieldControl}>{children}</View>
    </View>
  )
}

export interface DateTimeFieldsProps {
  title?: string
  date: string
  time: string
  onDate: (value: string) => void
  onTime: (value: string) => void
}

export function DateTimeFields({
  title = '记录时间',
  date,
  time,
  onDate,
  onTime,
}: DateTimeFieldsProps) {
  return (
    <View>
      <Text className={styles.dateTimeTitle}>{title}</Text>
      <View className={styles.twoFields}>
        <Field label='日期'>
          <Picker
            mode='date'
            value={date}
            onChange={(e: GrowthPickerEvent) => onDate(String(e.detail.value))}
          >
            <Text className={styles.pickerText}>{date}</Text>
          </Picker>
        </Field>
        <Field label='时间'>
          <Picker
            mode='time'
            value={time}
            onChange={(e: GrowthPickerEvent) => onTime(String(e.detail.value))}
          >
            <Text className={styles.pickerText}>{time}</Text>
          </Picker>
        </Field>
      </View>
    </View>
  )
}
