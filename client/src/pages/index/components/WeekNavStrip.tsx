/**
 * 首页横向周龄导航条
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { BornHomeDashboard } from '../../../api/home'
import { HOME_ASSETS } from '../constants'
import styles from '../index.module.scss'
import { resolveWeekDotStyleKey } from '../utils/home-ui'

export interface WeekNavStripProps {
  weekNav: BornHomeDashboard['weekNav']
  onWeekClick: (weekNumber: number, locked: boolean) => void
}

export function WeekNavStrip({ weekNav, onWeekClick }: WeekNavStripProps) {
  return (
    <ScrollView className={styles.weekScroll} scrollX enhanced showScrollbar={false}>
      <View className={styles.weekList}>
        {weekNav.map((week) => (
          <View
            key={week.weekNumber}
            className={[
              styles.weekCard,
              week.completed ? styles.weekCardCompleted : styles.weekCardTodo,
              week.selected ? styles.weekCardActive : '',
              week.locked ? styles.weekCardLocked : '',
            ].join(' ')}
            onClick={() => onWeekClick(week.weekNumber, week.locked)}
          >
            {week.completed ? (
              <View className={styles.weekCheck}>
                <MediaImage
                  className={styles.weekCheckIcon}
                  src={HOME_ASSETS.weekCompleted}
                  mode='aspectFit'
                />
              </View>
            ) : null}
            <Text className={styles.weekTitle}>第{week.weekNumber}周</Text>
            <Text className={styles.weekRange}>{week.dateRange}</Text>
            <View className={styles.weekDots}>
              {week.dots.map((dot, index) => (
                <View
                  key={`${week.weekNumber}-${index}`}
                  className={styles[resolveWeekDotStyleKey(dot)]}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
