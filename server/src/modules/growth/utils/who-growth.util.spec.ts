import { Gender } from '../../baby/enums/gender.enum';
import {
  estimateWhoPercentile,
  resolveWhoGender,
  whoPercentileValue,
} from './who-growth.util';

describe('who-growth.util', () => {
  it('returns higher percentile for heavier infant at same age', () => {
    const ageMonths = 3;
    const low = estimateWhoPercentile('male', 'weightKg', ageMonths, 5.5);
    const high = estimateWhoPercentile('male', 'weightKg', ageMonths, 7.5);
    expect(high).toBeGreaterThan(low);
  });

  it('interpolates WHO P50 between months', () => {
    const month2 = whoPercentileValue('female', 'weightKg', 2, 'p50');
    const month3 = whoPercentileValue('female', 'weightKg', 3, 'p50');
    expect(month3).toBeGreaterThan(month2);
  });

  it('defaults undisclosed gender to male table', () => {
    const gender = resolveWhoGender(Gender.UNDISCLOSED);
    const value = whoPercentileValue(gender, 'heightCm', 6, 'p50');
    expect(value).toBeGreaterThan(60);
  });
});
