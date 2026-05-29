/**
 * 预产期模式成长看板：三 Tab 展示孕期关注点（只读）。
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import type { GrowthDashboard } from '../../../../api/growth'
import type { GrowthTabKey } from '../../types'
import { setAiPendingPrompt } from '../../../../utils/tab-navigation-intent'
import styles from './index.module.scss'

export interface PrenatalConcernCard {
  title: string
  body: string
  aiPrompt?: string
}

export interface PrenatalGrowthPanelProps {
  activeTab: GrowthTabKey
  babyId: string
  concerns: NonNullable<GrowthDashboard['prenatalConcerns']>
  /** 出生后预习 Tab：展示全部关注点 */
  showAllConcerns?: boolean
}

function resolveCards(
  tab: GrowthTabKey,
  concerns: PrenatalGrowthPanelProps['concerns'],
): PrenatalConcernCard[] {
  if (tab === 'feeding') {
    return concerns.feeding
  }
  if (tab === 'sleep') {
    return concerns.sleep
  }
  return concerns.growth
}

export function PrenatalGrowthPanel({
  activeTab,
  babyId,
  concerns,
  showAllConcerns = false,
}: PrenatalGrowthPanelProps) {
  const cards = showAllConcerns
    ? [...concerns.feeding, ...concerns.sleep, ...concerns.growth]
    : resolveCards(activeTab, concerns)

  const handleAskAi = (prompt?: string) => {
    if (!prompt) {
      return
    }
    setAiPendingPrompt(prompt)
    void Taro.switchTab({ url: '/pages/ai-assistant/index' })
  }

  const handleBirthTransition = () => {
    void Taro.navigateTo({
      url: `/pages/prenatal/birth-transition/index?babyId=${babyId}`,
    })
  }

  return (
    <View className={styles.wrap}>
      {cards.map((card) => (
        <View key={card.title} className={styles.card}>
          <Text className={styles.cardTitle}>{card.title}</Text>
          <Text className={styles.cardBody}>{card.body}</Text>
          {card.aiPrompt ? (
            <View
              className={styles.aiLink}
              onClick={() => handleAskAi(card.aiPrompt)}
            >
              <Text>去问 AI ›</Text>
            </View>
          ) : null}
        </View>
      ))}

      <View className={styles.footer}>
        <Text className={styles.footerTitle}>出生后开启成长记录</Text>
        <Text className={styles.footerText}>
          填写出生日期后，可在此记录喂养、睡眠与身高体重等数据。
        </Text>
        <View className={styles.footerButton} onClick={handleBirthTransition}>
          <Text>去填写出生日期</Text>
        </View>
      </View>
    </View>
  )
}
