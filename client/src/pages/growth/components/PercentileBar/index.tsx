/**
 * 胎儿生长百分位条（科普展示，非诊断）
 */
import { Text, View } from '@tarojs/components'
import styles from './index.module.scss'

export interface PercentileBarProps {
  percentile: number | null
  /** 展示在条下方的说明，如「体重」 */
  label?: string
}

export function PercentileBar({ percentile, label }: PercentileBarProps) {
  if (percentile == null) {
    return null
  }
  const clamped = Math.max(1, Math.min(99, percentile))
  const leftPercent = `${clamped}%`

  return (
    <View className={styles.wrap}>
      <View className={styles.track}>
        <View className={styles.band} style={{ left: '10%', right: '10%' }} />
        <View className={styles.marker} style={{ left: leftPercent }} />
      </View>
      <View className={styles.labels}>
        <Text className={styles.label}>P10</Text>
        <Text className={styles.label}>P50</Text>
        <Text className={styles.label}>P90</Text>
      </View>
      <Text className={styles.pValue}>
        {label ? `${label} ` : ''}约 P{clamped}（同孕周参考）
      </Text>
    </View>
  )
}
