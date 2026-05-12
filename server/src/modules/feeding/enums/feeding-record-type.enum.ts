/**
 * 单次喂养记录的类型
 *
 * 来源：mermaid `睡眠记录写入与今日聚合更新.mermaid` 中喂养表单
 *      「类型、时间、奶量、辅食」等输入；以及 PRD「成长TAB-记录喂养」。
 *
 * 与档案级 {@link FeedingType} 解耦：
 * - 同一个混合喂养的宝宝可能存在「亲喂 / 瓶喂 / 辅食」多种单次记录；
 * - 故按行为粒度细分，避免聚合时丢失信息。
 */
export enum FeedingRecordType {
  /** 亲喂（直接哺乳） */
  BREAST = 'breast',
  /** 瓶喂母乳（已挤出） */
  BOTTLE_BREAST = 'bottle_breast',
  /** 配方奶 */
  FORMULA = 'formula',
  /** 辅食 */
  SOLID = 'solid',
  /** 水/其他液体 */
  WATER = 'water',
}
