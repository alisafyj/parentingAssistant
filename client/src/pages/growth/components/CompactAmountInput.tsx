/**
 * 紧凑型数字输入框（奶量 ml、辅食勺数/克数等）
 */
import { Input, Text, View } from '@tarojs/components'
import type { GrowthInputEvent } from '../types'
import styles from '../index.module.scss'

export interface CompactAmountInputProps {
  value: string
  placeholder?: string
  unit?: string
  maxlength?: number
  /** 仅保留非负整数 */
  digitsOnly?: boolean
  onChange: (value: string) => void
}

function sanitizeDigits(raw: string): string {
  return raw.replace(/\D/g, '')
}

export function CompactAmountInput({
  value,
  placeholder = '',
  unit,
  maxlength = 4,
  digitsOnly = true,
  onChange,
}: CompactAmountInputProps) {
  return (
    <View className={styles.compactAmountWrap}>
      <Input
        className={styles.compactAmountInput}
        type='number'
        value={value}
        placeholder={placeholder}
        maxlength={maxlength}
        onInput={(event: GrowthInputEvent) => {
          const next = event.detail.value
          onChange(digitsOnly ? sanitizeDigits(next) : next)
        }}
      />
      {unit ? <Text className={styles.compactAmountUnit}>{unit}</Text> : null}
    </View>
  )
}
