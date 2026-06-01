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

interface NewbornConcernSection {
  key: 'feeding' | 'sleep'
  title: string
  subtitle: string
  icon: string
  cards: PrenatalConcernCard[]
}

export interface PrenatalGrowthPanelProps {
  activeTab: GrowthTabKey
  babyId: string
  concerns: NonNullable<GrowthDashboard['prenatalConcerns']>
  /** 新生儿照护 Tab：只展示出生后照护准备，不混入孕期身体变化 */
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

function resolveNewbornSections(
  concerns: PrenatalGrowthPanelProps['concerns'],
): NewbornConcernSection[] {
  return [
    {
      key: 'feeding',
      title: '喂养准备',
      subtitle: '先理解信号，出生后再按真实情况记录',
      icon: '🍼',
      cards: concerns.feeding,
    },
    {
      key: 'sleep',
      title: '睡眠与照护',
      subtitle: '提前布置安全环境，减少产后临时决策',
      icon: '🌙',
      cards: concerns.sleep,
    },
  ]
}

export function PrenatalGrowthPanel({
  activeTab,
  babyId,
  concerns,
  showAllConcerns = false,
}: PrenatalGrowthPanelProps) {
  const cards = showAllConcerns
    ? [...concerns.feeding, ...concerns.sleep]
    : resolveCards(activeTab, concerns)
  const newbornSections = showAllConcerns ? resolveNewbornSections(concerns) : []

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
      {showAllConcerns ? (
        <>
          <View className={styles.newbornHero}>
            <Text className={styles.newbornHeroKicker}>出生后再开始记录</Text>
            <Text className={styles.newbornHeroTitle}>先把第一周照护想清楚</Text>
            <Text className={styles.newbornHeroText}>
              这里不安排打卡，只帮你提前熟悉喂养、安全睡眠和夜间照护几个高频场景。
            </Text>
            <View className={styles.newbornStats}>
              <View className={styles.newbornStatItem}>
                <Text className={styles.newbornStatValue}>{cards.length}</Text>
                <Text className={styles.newbornStatLabel}>条照护要点</Text>
              </View>
              <View className={styles.newbornStatDivider} />
              <View className={styles.newbornStatItem}>
                <Text className={styles.newbornStatValue}>0</Text>
                <Text className={styles.newbornStatLabel}>孕期记录负担</Text>
              </View>
            </View>
          </View>

          {newbornSections.map((section) => (
            <View key={section.key} className={styles.sectionBlock}>
              <View className={styles.sectionHeader}>
                <Text className={styles.sectionIcon}>{section.icon}</Text>
                <View className={styles.sectionCopy}>
                  <Text className={styles.sectionTitle}>{section.title}</Text>
                  <Text className={styles.sectionSubtitle}>{section.subtitle}</Text>
                </View>
              </View>

              {section.cards.map((card, index) => (
                <View key={card.title} className={styles.newbornCard}>
                  <Text className={styles.cardIndex}>
                    {`0${index + 1}`.slice(-2)}
                  </Text>
                  <View className={styles.newbornCardBody}>
                    <Text className={styles.cardTitle}>{card.title}</Text>
                    <Text className={styles.cardBody}>{card.body}</Text>
                    {card.aiPrompt ? (
                      <View
                        className={styles.aiLink}
                        onClick={() => handleAskAi(card.aiPrompt)}
                      >
                        <Text>带着这个问题问 AI ›</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ))}
        </>
      ) : (
        cards.map((card) => (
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
        ))
      )}

      <View className={styles.footer}>
        <Text className={styles.footerTitle}>出生后开启完整记录</Text>
        <Text className={styles.footerText}>
          这里先帮你了解喂养和安全睡眠等新生儿照护要点；填写出生日期后，可记录喂养、睡眠与身高体重等数据。
        </Text>
        <View className={styles.footerButton} onClick={handleBirthTransition}>
          <Text>去填写出生日期</Text>
        </View>
      </View>
    </View>
  )
}
