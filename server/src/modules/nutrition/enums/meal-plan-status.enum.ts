/**
 * 辅食计划状态。
 */
export enum MealPlanStatus {
  /** 已生成，等待家长打卡 */
  PLANNED = 'planned',
  /** 已吃，并已同步写入 feeding_records */
  EATEN = 'eaten',
  /** 家长主动跳过 */
  SKIPPED = 'skipped',
}
