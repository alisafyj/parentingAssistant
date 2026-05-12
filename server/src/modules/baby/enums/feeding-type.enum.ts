/**
 * 宝宝主喂养方式（档案级别，描述长期偏好）
 *
 * 来源：PRD 2.2.3「母乳 / 配方奶 / 混合喂养」。
 * 与 {@link FeedingRecordType}（单次喂养行为的类型）区分使用：
 * - 此处描述宝宝长期主喂养方式；
 * - FeedingRecordType 描述每次喂养记录的具体形态。
 */
export enum FeedingType {
  /** 纯母乳 */
  BREAST = 'breast',
  /** 纯配方奶 */
  FORMULA = 'formula',
  /** 混合喂养 */
  MIXED = 'mixed',
}
