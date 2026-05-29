import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from './due-date.util';

describe('computeDueDateStatus', () => {
  it('未到期时返回孕周与倒计时', () => {
    const status = computeDueDateStatus('2026-06-15', new Date(2026, 4, 29));
    expect(status.daysUntilDue).toBe(17);
    expect(status.overdueDays).toBe(0);
    expect(status.isOverdue).toBe(false);
    expect(status.isOverdueWarning).toBe(false);
    expect(status.pregnancyWeek).toBeGreaterThanOrEqual(1);
    expect(status.pregnancyWeek).toBeLessThanOrEqual(40);
  });

  it('当天 isDueToday', () => {
    const status = computeDueDateStatus('2026-05-29', new Date(2026, 4, 29));
    expect(status.isDueToday).toBe(true);
    expect(status.daysUntilDue).toBe(0);
  });

  it('过期超过 7 天触发 isOverdueWarning', () => {
    const status = computeDueDateStatus('2026-05-20', new Date(2026, 4, 29));
    expect(status.overdueDays).toBe(9);
    expect(status.isOverdueWarning).toBe(true);
  });

  it('超过 40 周未来范围 pregnancyWeek 为 null', () => {
    const status = computeDueDateStatus('2027-07-01', new Date(2026, 4, 29));
    expect(status.pregnancyWeek).toBeNull();
  });
});

describe('buildDueAgeLabel', () => {
  it('过期文案', () => {
    const label = buildDueAgeLabel(
      computeDueDateStatus('2026-05-01', new Date(2026, 4, 29)),
    );
    expect(label).toContain('已超过预产期');
  });
});
