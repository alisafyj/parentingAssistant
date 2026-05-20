/**
 * 创建宝宝两步进度条
 */
import { Text, View } from '@tarojs/components'
import type { CreateBabyStep } from '../types'
import styles from '../index.module.scss'

export interface CreateProgressProps {
  step: CreateBabyStep
}

export function CreateProgress({ step }: CreateProgressProps) {
  return (
    <View className={styles.progress}>
      <View className={styles.progressItem}>
        <View className={step === 1 ? styles.progressDotActive : styles.progressDotDone}>
          <Text>{step === 1 ? '1' : '✓'}</Text>
        </View>
        <Text className={step === 1 ? styles.progressStepActive : styles.progressStepMuted}>
          Step 1
        </Text>
        {step === 2 ? <Text className={styles.progressSub}>基本信息</Text> : null}
      </View>
      <View className={step === 1 ? styles.progressLine : styles.progressLineActive} />
      <View className={styles.progressItem}>
        <View className={step === 2 ? styles.progressDotActive : styles.progressDotMuted}>
          <Text>2</Text>
        </View>
        <Text className={step === 2 ? styles.progressStepActive : styles.progressStepMuted}>
          Step 2
        </Text>
        {step === 2 ? <Text className={styles.progressSubActive}>可选信息</Text> : null}
      </View>
    </View>
  )
}
