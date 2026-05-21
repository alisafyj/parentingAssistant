/**
 * 计划状态到前端样式/文案的映射。
 */
import type { PlanStatus } from '../../../api/education'

export function planStatusLabel(status: PlanStatus): string {
  if (status === 'interacted') {
    return '已完成'
  }
  if (status === 'joined') {
    return '待互动'
  }
  if (status === 'skipped') {
    return '已跳过'
  }
  return '未加入'
}

export function planStatusClassKey(
  status: PlanStatus,
): 'planDone' | 'planJoined' | 'planSkipped' | 'planPlanned' {
  if (status === 'interacted') {
    return 'planDone'
  }
  if (status === 'joined') {
    return 'planJoined'
  }
  if (status === 'skipped') {
    return 'planSkipped'
  }
  return 'planPlanned'
}
