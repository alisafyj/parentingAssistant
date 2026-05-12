/**
 * 计划类型
 *
 * 来源：mermaid `早教本周计划生成与进度更新.mermaid`
 *      「批量插入 plan 表，plan_type=1, scheduled_date=本周」。
 *
 * - WEEKLY：系统按宝宝周龄自动生成的本周计划（默认场景）；
 * - DAILY ：首页今日推荐拆分到日的轻计划；
 * - CUSTOM：用户手动添加的自定义亲子活动。
 */
export enum PlanType {
  /** 系统按周生成 */
  WEEKLY = 'weekly',
  /** 按日推荐 */
  DAILY = 'daily',
  /** 用户自定义 */
  CUSTOM = 'custom',
}
