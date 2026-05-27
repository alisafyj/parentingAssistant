import { monthAge, monthAgeInt, toYmd } from './growth-date.util';

describe('growth-date.util', () => {
  it('toYmd formats date', () => {
    expect(toYmd(new Date(2026, 4, 20))).toBe('2026-05-20');
  });

  it('monthAge is non-negative', () => {
    const birth = toYmd(new Date(2026, 0, 1));
    expect(monthAge(birth)).toBeGreaterThanOrEqual(0);
  });

  it('monthAgeInt returns integer calendar months for DB filters', () => {
    const birth = '2025-10-01';
    expect(monthAgeInt(birth, '2026-05-27')).toBe(7);
    expect(Number.isInteger(monthAgeInt(birth, '2026-05-27'))).toBe(true);
  });
});
