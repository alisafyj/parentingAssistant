/**
 * B 超测量项表单项：标签、参考区间说明、输入框
 */
import { Input, Text, View } from '@tarojs/components'
import type { GrowthInputEvent } from '../../types'
import styles from '../index.module.scss'

export interface MeasureFieldProps {
  label: string
  optional?: boolean
  rangeHint?: string
  placeholder: string
  value: string
  onInput: (value: string) => void
  inputType?: 'digit' | 'number' | 'text'
}

export function MeasureField({
  label,
  optional = false,
  rangeHint,
  placeholder,
  value,
  onInput,
  inputType = 'digit',
}: MeasureFieldProps) {
  const handleInput = (event: GrowthInputEvent) => {
    onInput(event.detail.value)
  }

  return (
    <View className={styles.field}>
      <View className={styles.labelRow}>
        <Text className={styles.label}>{label}</Text>
        <Text className={optional ? styles.tagOptional : styles.tagHint}>
          {optional ? '选填' : '见报告填写'}
        </Text>
      </View>
      {rangeHint ? (
        <Text className={styles.rangeHint}>{rangeHint}</Text>
      ) : null}
      <Input
        className={styles.input}
        type={inputType}
        placeholder={placeholder}
        placeholderClass={styles.inputPlaceholder}
        value={value}
        onInput={handleInput}
      />
    </View>
  )
}
