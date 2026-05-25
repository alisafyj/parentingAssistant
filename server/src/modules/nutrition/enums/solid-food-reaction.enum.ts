/**
 * 辅食试吃后的家长观察记录。
 *
 * 有异常反应时，后续自动计划会避开同名食材，并提示咨询医生。
 */
export enum SolidFoodReaction {
  /** 无明显不适 */
  NONE = 'none',
  /** 不太喜欢/拒绝进食 */
  REFUSE = 'refuse',
  /** 皮疹/荨麻疹等皮肤反应 */
  RASH = 'rash',
  /** 呕吐 */
  VOMIT = 'vomit',
  /** 腹泻 */
  DIARRHEA = 'diarrhea',
  /** 家长记录的其他异常 */
  OTHER = 'other',
}
