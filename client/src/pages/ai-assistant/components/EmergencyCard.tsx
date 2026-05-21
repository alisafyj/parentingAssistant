/**
 * 紧急就医全屏卡片。
 */
import { Text, View } from '@tarojs/components'
import type { EmergencyResponse } from '../../../api/ai'
import styles from '../index.module.scss'

export interface EmergencyCardProps {
  response: EmergencyResponse
  onCall: () => void
  onClose: () => void
}

export function EmergencyCard({ response, onCall, onClose }: EmergencyCardProps) {
  return (
    <View className={styles.emergencyOverlay}>
      <View className={styles.emergencyCard}>
        <Text className={styles.emergencyIcon}>!</Text>
        <Text className={styles.emergencyTitle}>请立即就医</Text>
        <Text className={styles.emergencyText}>
          你描述的情况可能属于需要紧急处理的危险信号。本工具不能替代医生判断，请优先联系急救或就近医疗机构。
        </Text>
        <Text className={styles.emergencyMatched}>
          命中：{response.matchedKeywords.join('、')}
        </Text>
        <View className={styles.emergencyCallButton} onClick={onCall}>
          <Text>拨打 {response.phone}</Text>
        </View>
        <View className={styles.emergencyCloseButton} onClick={onClose}>
          <Text>我知道了</Text>
        </View>
        <Text className={styles.emergencyDisclaimer}>
          本工具仅提供健康科普信息，不构成医疗建议或诊断。
        </Text>
      </View>
    </View>
  )
}
