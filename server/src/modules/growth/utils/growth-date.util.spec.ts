import {
  addDays,
  buildAgeLabel,
  monthAge,
  monthAgeInt,
  startOfLocalDay,
  toYmd,
} from './growth-date.util';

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

  it('buildAgeLabel uses integer months for display', () => {
    const birth = toYmd(addDays(startOfLocalDay(new Date()), -1));
    const label = buildAgeLabel(birth, 1);
    expect(label).toBe('0个月第1周');
    expect(label).not.toMatch(/\d+\.\d+个月/);
    expect(monthAge(birth)).toBeGreaterThan(0);
    expect(monthAgeInt(birth)).toBe(0);
  });
});
