import { monthAge, toYmd } from './growth-date.util';

describe('growth-date.util', () => {
  it('toYmd formats date', () => {
    expect(toYmd(new Date(2026, 4, 20))).toBe('2026-05-20');
  });

  it('monthAge is non-negative', () => {
    const birth = toYmd(new Date(2026, 0, 1));
    expect(monthAge(birth)).toBeGreaterThanOrEqual(0);
  });
});
