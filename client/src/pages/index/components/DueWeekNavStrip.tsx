/**
 * 预产期模式首页：孕周横向导航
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
              styles.weekCard,
              styles.weekCardTodo,
              week.selected ? styles.weekCardActive : '',
              week.locked ? styles.weekCardLocked : '',
            ].join(' ')}
            onClick={() => onWeekClick(week.pregnancyWeek, week.locked)}
          >
            <Text className={styles.weekTitle}>{week.label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
