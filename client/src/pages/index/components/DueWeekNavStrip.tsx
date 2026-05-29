/**
 * 预产期模式首页：孕周横向导航（温馨样式）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import type { DueHomeDashboard } from '../../../api/home'
import styles from '../index.module.scss'

export interface DueWeekNavStripProps {
  dueNav: DueHomeDashboard['dueNav']
  onWeekClick: (pregnancyWeek: number, locked: boolean) => void
}

export function DueWeekNavStrip({ dueNav, onWeekClick }: DueWeekNavStripProps) {
  return (
    <ScrollView className={styles.weekScroll} scrollX enhanced showScrollbar={false}>
      <View className={styles.weekList}>
        {dueNav.map((week) => (
          <View
            key={week.pregnancyWeek}
            className={[
              styles.dueWeekCard,
              week.selected ? styles.dueWeekCardActive : '',
              week.locked ? styles.dueWeekCardLocked : '',
            ].join(' ')}
            onClick={() => onWeekClick(week.pregnancyWeek, week.locked)}
          >
            <Text className={styles.dueWeekTitle}>{week.label}</Text>
            {week.locked ? (
              <Text className={styles.dueWeekLockHint}>未解锁</Text>
            ) : null}
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
