/**
 * WHO 生长标准：插值与百分位估算
 */
import { Gender } from '../../baby/enums/gender.enum';
import {
  WHO_GROWTH_TABLES,
  WHO_PERCENTILE_LABELS,
  type WhoGender,
  type WhoPercentileKey,
  type WhoPercentileTable,
} from '../data/who-growth-percentiles';
import type { GrowthMetric } from './growth-chart.util';

const PERCENTILE_NUMBERS = [3, 15, 50, 85, 97] as const;

export function resolveWhoGender(gender: Gender | null | undefined): WhoGender {
  return gender === Gender.FEMALE ? 'female' : 'male';
}

function interpolateSeries(values: number[], ageMonths: number): number {
  const month = Math.max(0, Math.min(24, ageMonths));
  const lower = Math.floor(month);
  const upper = Math.ceil(month);
  if (lower === upper) {
    return values[lower] ?? values[values.length - 1];
  }
  const start = values[lower] ?? values[0];
  const end = values[upper] ?? values[values.length - 1];
  return start + (end - start) * (month - lower);
}

export function whoPercentileValue(
  gender: WhoGender,
  metric: GrowthMetric,
  ageMonths: number,
  percentileKey: WhoPercentileKey,
): number {
  const table = WHO_GROWTH_TABLES[gender][metric];
  const raw = interpolateSeries(table[percentileKey], ageMonths);
  const digits = metric === 'weightKg' ? 2 : 1;
  return Number(raw.toFixed(digits));
}

export function estimateWhoPercentile(
  gender: WhoGender,
  metric: GrowthMetric,
  ageMonths: number,
  value: number,
): number {
  const table = WHO_GROWTH_TABLES[gender][metric];
  const curveValues = PERCENTILE_NUMBERS.map((percentile) =>
    interpolateSeries(table[`p${percentile}` as WhoPercentileKey], ageMonths),
  );

  if (value <= curveValues[0]) {
    return Math.max(1, Math.round((value / curveValues[0]) * 3));
  }
  if (value >= curveValues[curveValues.length - 1]) {
    return Math.min(
      99,
      Math.round(
        97 +
          ((value - curveValues[curveValues.length - 1]) /
            curveValues[curveValues.length - 1]) *
            10,
      ),
    );
  }

  for (let index = 0; index < curveValues.length - 1; index += 1) {
    const lower = curveValues[index];
    const upper = curveValues[index + 1];
    if (value >= lower && value <= upper) {
      const ratio = (value - lower) / Math.max(upper - lower, 0.0001);
      return Math.round(
        PERCENTILE_NUMBERS[index] +
          ratio * (PERCENTILE_NUMBERS[index + 1] - PERCENTILE_NUMBERS[index]),
      );
    }
  }

  return 50;
}

export function buildWhoReferenceLines(
  gender: WhoGender,
  metric: GrowthMetric,
  ageMonthsList: number[],
): Array<{
  label: 'P3' | 'P15' | 'P50' | 'P85' | 'P97';
  points: Array<{ month: number; value: number }>;
}> {
  const months =
    ageMonthsList.length > 0
      ? [...new Set(ageMonthsList.map((month) => Number(month.toFixed(2))))].sort(
          (a, b) => a - b,
        )
      : [0, 3, 6, 9, 12];

  return WHO_PERCENTILE_LABELS.map(({ key, label }) => ({
    label,
    points: months.map((month) => ({
      month,
      value: whoPercentileValue(gender, metric, month, key),
    })),
  }));
}

export function getWhoTable(
  gender: WhoGender,
  metric: GrowthMetric,
): WhoPercentileTable {
  return WHO_GROWTH_TABLES[gender][metric];
}
