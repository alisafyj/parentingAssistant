/**
 * 常见过敏风险等级。
 *
 * 仅用于排敏计划排序与提示，不作为诊断依据。
 */
export enum AllergenLevel {
  /** 常规低敏食材 */
  LOW = 'low',
  /** 需观察的中等风险食材 */
  MEDIUM = 'medium',
  /** 高风险食材，P1-A 暂不进入自动计划 */
  HIGH = 'high',
}
