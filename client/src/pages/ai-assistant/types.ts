/**
 * AI 助手页面局部类型。
 */
/** 预设分类 key：出生后与孕期由服务端下发，前端不写死枚举。 */
export type AiPresetCategoryKey = string

export interface AiPresetQuestionCategory {
  key: AiPresetCategoryKey
  label: string
  icon: string
  questions: string[]
}
