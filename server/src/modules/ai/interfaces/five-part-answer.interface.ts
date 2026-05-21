/**
 * AI 五段式结构化回答。
 *
 * 前端只能依赖该结构渲染卡片，禁止从自由文本中临时解析。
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

export interface EmergencyResponse {
  flag: 'emergency';
  message: string;
  phone: string;
  matchedKeywords: string[];
}
