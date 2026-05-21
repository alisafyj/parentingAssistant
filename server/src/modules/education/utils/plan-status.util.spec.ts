import { PlanStatus } from '../enums/plan-status.enum';
import {
  canInteractPlan,
  canJoinPlan,
  isPlanDone,
} from './plan-status.util';

describe('plan-status.util', () => {
  it('仅 planned 可加入我的计划', () => {
    expect(canJoinPlan(PlanStatus.PLANNED)).toBe(true);
    expect(canJoinPlan(PlanStatus.JOINED)).toBe(false);
  });

  it('planned/joined 可记录玩过', () => {
    expect(canInteractPlan(PlanStatus.PLANNED)).toBe(true);
    expect(canInteractPlan(PlanStatus.JOINED)).toBe(true);
    expect(canInteractPlan(PlanStatus.INTERACTED)).toBe(false);
  });

  it('interacted 是完成态', () => {
    expect(isPlanDone(PlanStatus.INTERACTED)).toBe(true);
    expect(isPlanDone(PlanStatus.SKIPPED)).toBe(false);
  });
});
