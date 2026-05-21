/**
 * AI 会话状态。
 *
 * 用枚举承载数据库状态，避免裸数字散落在业务逻辑中。
 */
export enum AiSessionStatus {
  ACTIVE = 1,
  DELETED = 9,
}
