import { GameModule } from '../enums/game-module.enum';
import {
  buildWeekdaySlots,
  buildWeekendSlots,
  buildWeeklyPlanSlots,
  secondsUntilWeekEnd,
  startOfWeekMonday,
  toYmd,
} from './weekly-plan-schedule.util';

describe('weekly-plan-schedule.util', () => {
  it('从任意工作日回到本周一', () => {
    const monday = startOfWeekMonday(new Date(2026, 4, 21));

    expect(toYmd(monday)).toBe('2026-05-18');
  });

  it('生成周一至周五 5 个模块槽位', () => {
    const monday = new Date(2026, 4, 18);
    const slots = buildWeekdaySlots(monday);

    expect(slots).toHaveLength(5);
    expect(slots[0]).toMatchObject({
      ymd: '2026-05-18',
      module: GameModule.GROSS_MOTOR,
    });
    expect(slots[4].ymd).toBe('2026-05-22');
  });

  it('生成周六至周日 2 个周末槽位', () => {
    const monday = new Date(2026, 4, 18);
    const slots = buildWeekendSlots(monday);

    expect(slots).toHaveLength(2);
    expect(slots[0].ymd).toBe('2026-05-23');
    expect(slots[1].ymd).toBe('2026-05-24');
  });

  it('合并生成整周 7 个槽位', () => {
    const monday = new Date(2026, 4, 18);
    const slots = buildWeeklyPlanSlots(monday);

    expect(slots).toHaveLength(7);
  });

  it('计算周剩余秒数不小于 60 秒', () => {
    expect(secondsUntilWeekEnd(new Date(2026, 4, 24, 23, 59, 30))).toBe(60);
  });
});
