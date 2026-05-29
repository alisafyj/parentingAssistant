import {
  estimateFetalPercentile,
  getReferenceWeightGrams,
  resetFetalGrowthStandardsCache,
  toGestationalWeeks,
} from './fetal-growth-standards.util';

describe('fetal-growth-standards.util', () => {
  beforeEach(() => {
    resetFetalGrowthStandardsCache();
  });

  it('toGestationalWeeks adds fractional day', () => {
    expect(toGestationalWeeks(28, 3)).toBeCloseTo(28.43, 2);
  });

  it('getReferenceWeightGrams for week 28', () => {
    const ref = getReferenceWeightGrams(28, 0);
    expect(ref).not.toBeNull();
    expect(ref!.p10Grams).toBeLessThan(ref!.p50Grams);
    expect(ref!.p50Grams).toBeLessThan(ref!.p90Grams);
  });

  it('estimateFetalPercentile near P50 for median value', () => {
    const ref = getReferenceWeightGrams(32, 0)!;
    const p = estimateFetalPercentile('efwGrams', 32, 0, ref.p50Grams);
    expect(p).toBeGreaterThanOrEqual(40);
    expect(p).toBeLessThanOrEqual(60);
  });
});
