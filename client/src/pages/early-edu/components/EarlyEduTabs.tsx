/**
 * 早教页顶部 Tab。
 */
import { Text, View } from '@tarojs/components'
import { EARLY_EDU_TABS } from '../constants'
import type { EarlyEduTabKey } from '../types'
import styles from '../index.module.scss'

export interface EarlyEduTabsProps {
  activeTab: EarlyEduTabKey
  onTabChange: (tab: EarlyEduTabKey) => void
}

export function EarlyEduTabs({ activeTab, onTabChange }: EarlyEduTabsProps) {
  return (
    <View className={styles.tabs}>
      {EARLY_EDU_TABS.map((item) => (
        <View
          key={item.key}
          className={`${styles.tabItem} ${
            activeTab === item.key ? styles.tabItemActive : ''
          }`}
          onClick={() => onTabChange(item.key)}
        >
          <Text>{item.label}</Text>
        </View>
      ))}
    </View>
  )
}
