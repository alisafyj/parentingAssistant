/**
 * 辅食计划来源。
 */
export enum MealPlanSource {
  /** 系统根据月龄和排敏状态生成 */
  GENERATED = 'generated',
  /** 家长从食物库手动加入 */
  MANUAL = 'manual',
}
