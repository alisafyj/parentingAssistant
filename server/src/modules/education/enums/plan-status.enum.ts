/**
 * 早教计划状态
 *
 * 来源：PRD 7.7「计划状态」、plan.entity 字段注释。
 *
 * - PLANNED：系统生成或推荐，用户尚未加入「我的计划」；
 * - JOINED：已加入当日/本周计划清单，尚未完成互动；
 * - INTERACTED：家长已记录「我们玩过啦」，对应写入 game_log；
 * - SKIPPED：用户主动跳过，不再在首页便签中提示。
 */
export enum PlanStatus {
  /** 未开始 / 仅系统推荐 */
  PLANNED = 'planned',
  /** 已加入我的计划 */
  JOINED = 'joined',
  /** 已完成互动（以 status 为准，兼容 is_completed） */
  INTERACTED = 'interacted',
  /** 已跳过 */
  SKIPPED = 'skipped',
}
