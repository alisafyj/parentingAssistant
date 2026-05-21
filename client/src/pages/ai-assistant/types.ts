/**
 * AI 助手页面局部类型。
 */
export type AiPresetCategoryKey =
  | 'feeding'
  | 'sleep'
  | 'earlyEdu'
  | 'poopSkin'
  | 'health'

export interface AiPresetQuestionCategory {
  key: AiPresetCategoryKey
  label: string
  icon: string
  questions: string[]
}
