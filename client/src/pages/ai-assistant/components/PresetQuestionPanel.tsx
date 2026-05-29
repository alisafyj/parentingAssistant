/**
 * 预设问题面板。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { AI_PRESET_CATEGORIES } from '../constants'
import type { AiPresetQuestionCategory } from '../types'
import type { AiPresetCategoryKey } from '../types'
import styles from '../index.module.scss'

export interface PresetQuestionPanelProps {
  categories?: AiPresetQuestionCategory[]
  activeCategory: AiPresetCategoryKey
  expanded: boolean
  collapsed: boolean
  onCategoryChange: (key: AiPresetCategoryKey) => void
  onQuestionClick: (question: string) => void
  onToggleExpanded: () => void
  onExpandCollapsed: () => void
}

export function PresetQuestionPanel({
  categories,
  activeCategory,
  expanded,
  collapsed,
  onCategoryChange,
  onQuestionClick,
  onToggleExpanded,
  onExpandCollapsed,
}: PresetQuestionPanelProps) {
  const list = categories?.length ? categories : AI_PRESET_CATEGORIES
  const active = list.find((item) => item.key === activeCategory) ?? list[0]
  const questions = (active?.questions ?? []).slice(0, expanded ? 6 : 3)

  if (collapsed) {
    return (
      <View className={styles.collapsedPreset} onClick={onExpandCollapsed}>
        <Text>还想了解别的？换个问题 →</Text>
      </View>
    )
  }

  return (
    <View className={styles.presetPanel}>
      <ScrollView className={styles.categoryScroll} scrollX enhanced showScrollbar={false}>
        <View className={styles.categoryList}>
          {list.map((item) => (
            <View
              key={item.key}
              className={`${styles.categoryItem} ${
                item.key === activeCategory ? styles.categoryItemActive : ''
              }`}
              onClick={() => onCategoryChange(item.key)}
            >
              <Text>{item.icon}</Text>
              <Text>{item.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View className={styles.questionList}>
        {questions.map((question, index) => (
          <View
            key={question}
            className={styles.questionItem}
            onClick={() => onQuestionClick(question)}
          >
            <Text className={styles.questionIndex}>{index + 1}</Text>
            <Text className={styles.questionText}>{question}</Text>
            <Text className={styles.questionArrow}>›</Text>
          </View>
        ))}
      </View>

      <View className={styles.moreButton} onClick={onToggleExpanded}>
        <Text>{expanded ? '▲ 收起' : '▼ 更多'}</Text>
      </View>
    </View>
  )
}
