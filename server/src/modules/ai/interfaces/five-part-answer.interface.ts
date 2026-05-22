/**
 * AI 旧版五段式结构化回答。
 *
 * 仅用于历史消息兼容；新回答统一使用 {@link AiStructuredAnswer}。
 */
export interface FivePartAnswer {
  disclaimer: string;
  possibleReasons: string[];
  suggestedActions: string[];
  avoidActions: string[];
  dangerSignals: string[];
  sources: string[];
  followUps: string[];
}

/** AI 回答意图类型，用于让卡片标题贴合用户问题。 */
export type AiAnswerType = 'symptom' | 'advice' | 'howto' | 'knowledge';

/** AI 通用结构化回答分段。 */
export interface AiAnswerSection {
  key: string;
  title: string;
  items: string[];
  level?: 'normal' | 'warning';
}

/**
 * AI 通用结构化回答。
 *
 * 前端只依赖 sections 渲染，不再把所有问题强行套入“可能原因”。
 */
export interface AiStructuredAnswer {
  disclaimer: string;
  answerType: AiAnswerType;
  sections: AiAnswerSection[];
  followUps: string[];
}

export interface EmergencyResponse {
  flag: 'emergency';
  message: string;
  phone: string;
  matchedKeywords: string[];
}
