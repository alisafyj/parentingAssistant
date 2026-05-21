/**
 * 早教计划状态流转纯函数。
 *
 * D-05 已确认：完成态以 PlanStatus + game_log 为准，is_completed 仅兼容旧查询。
 */
import { PlanStatus } from '../enums/plan-status.enum';

export function canJoinPlan(status: PlanStatus): boolean {
  return status === PlanStatus.PLANNED;
}

export function canInteractPlan(status: PlanStatus): boolean {
  return status === PlanStatus.PLANNED || status === PlanStatus.JOINED;
}

/** 已加入且未互动时可取消加入，恢复为 planned。 */
export function canLeavePlan(status: PlanStatus): boolean {
  return status === PlanStatus.JOINED;
}

export function isPlanDone(status: PlanStatus): boolean {
  return status === PlanStatus.INTERACTED;
}
