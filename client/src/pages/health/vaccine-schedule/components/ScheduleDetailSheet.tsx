/**
 * 健康日程详情与操作底部面板
 */
import { Picker, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useMemo, useState } from 'react'
import type { HealthScheduleItemView } from '../../../../api/health-schedule'
import styles from './ScheduleDetailSheet.module.scss'

export interface ScheduleDetailSheetProps {
  item: HealthScheduleItemView
  onClose: () => void
  onComplete: (item: HealthScheduleItemView) => void
  onSkip: (item: HealthScheduleItemView, reason: string) => void
  onPostpone: (item: HealthScheduleItemView, plannedDate: string) => void
}

const SKIP_REASONS = [
  '已在其他地方接种',
  '选择不接种该疫苗',
  '医生建议暂缓',
  '其他原因',
]

export function ScheduleDetailSheet({
  item,
  onClose,
  onComplete,
  onSkip,
  onPostpone,
}: ScheduleDetailSheetProps) {
  const [postponeDate, setPostponeDate] = useState(item.plannedDate)

  const completeLabel = useMemo(
    () => (item.scheduleType === 'checkup' ? '确认已体检' : '确认已接种'),
    [item.scheduleType],
  )

  const handleSkip = useCallback(() => {
    void Taro.showActionSheet({
      itemList: SKIP_REASONS,
      success: (res) => {
        const reason = SKIP_REASONS[res.tapIndex] ?? '其他原因'
        onSkip(item, reason)
      },
    })
  }, [item, onSkip])

  const canOperate =
    item.status === 'pending' || item.status === 'postponed'

  return (
    <View className={styles.mask} onClick={onClose}>
      <View
        className={styles.sheet}
        onClick={(event) => {
          event.stopPropagation()
        }}
      >
        <Text className={styles.sheetTitle}>
          {item.title}
          {item.doseLabel ? ` ${item.doseLabel}` : ''}
        </Text>
        <Text className={styles.meta}>计划日 {item.plannedDate}</Text>
        {item.tips ? <Text className={styles.tips}>{item.tips}</Text> : null}
        <Text className={styles.disclaimerHint}>
          推迟仅用于日程记录，具体补种安排请咨询接种门诊或儿保机构。
        </Text>

        {canOperate ? (
          <View className={styles.actions}>
            <Text
              className={styles.btnPrimary}
              onClick={() => onComplete(item)}
            >
              {completeLabel}
            </Text>

            <View className={styles.postponeRow}>
              <Text className={styles.postponeLabel}>调整到</Text>
              <Picker
                mode='date'
                value={postponeDate}
                onChange={(event) => {
                  const value = event.detail.value
                  if (typeof value === 'string') {
                    setPostponeDate(value)
                  }
                }}
              >
                <Text className={styles.datePick}>{postponeDate}</Text>
              </Picker>
              <Text
                className={styles.btnGhost}
                onClick={() => onPostpone(item, postponeDate)}
              >
                确认推迟
              </Text>
            </View>

            <Text className={styles.btnGhostFull} onClick={handleSkip}>
              跳过此项
            </Text>
          </View>
        ) : (
          <Text className={styles.doneHint}>该项已记录，可在列表中查看状态。</Text>
        )}

        <Text className={styles.closeLink} onClick={onClose}>
          关闭
        </Text>
      </View>
    </View>
  )
}
