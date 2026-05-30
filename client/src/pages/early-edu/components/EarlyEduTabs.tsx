/**
 * 早教页顶部 Tab。
 */
import { Text, View } from '@tarojs/components'
import { getEarlyEduTabs } from '../constants'
import type { BabyProfileMode } from '../../../types/user'
import type { EarlyEduTabKey } from '../types'
import styles from '../index.module.scss'

export interface EarlyEduTabsProps {
  profileMode?: BabyProfileMode
  activeTab: EarlyEduTabKey
  onTabChange: (tab: EarlyEduTabKey) => void
}

export function EarlyEduTabs({
  profileMode,
  activeTab,
  onTabChange,
}: EarlyEduTabsProps) {
  const tabs = getEarlyEduTabs(profileMode)
  return (
    <View className={styles.tabs}>
      {tabs.map((item) => (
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
