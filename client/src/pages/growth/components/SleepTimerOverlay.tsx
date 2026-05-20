/**
 * 成长页 - 睡眠计时全屏层
 */
import { Button, Text, View } from '@tarojs/components'
import { pad2 } from '../utils/date'
import styles from '../index.module.scss'

export interface SleepTimerOverlayProps {
  sleepTimerStart: string
  timerNow: number
  onWakeUp: () => void
  onCancel: () => void
}

export function SleepTimerOverlay({
  sleepTimerStart,
  timerNow,
  onWakeUp,
  onCancel,
}: SleepTimerOverlayProps) {
  const elapsed = Math.max(
    0,
    Math.floor((timerNow - new Date(sleepTimerStart).getTime()) / 1000),
  )
  const hours = Math.floor(elapsed / 3600)
  const minutes = Math.floor((elapsed % 3600) / 60)
  const seconds = elapsed % 60

  return (
    <View className={styles.timerPage} catchMove>
      <View className={styles.timerStars}>
        <Text>z</Text>
        <Text>Z</Text>
        <Text>z</Text>
      </View>
      <Text className={styles.timerTitle}>宝宝正在睡觉</Text>
      <Text className={styles.timerValue}>
        {pad2(hours)}:{pad2(minutes)}:{pad2(seconds)}
      </Text>
      <Text className={styles.timerHint}>
        超过 3 小时无互动时，记得确认宝宝是否已经醒来
      </Text>
      <Button className={styles.wakeButton} onClick={() => void onWakeUp()}>
        醒来
      </Button>
      <Text className={styles.timerCancel} onClick={onCancel}>
        取消本次计时
      </Text>
    </View>
  )
}
