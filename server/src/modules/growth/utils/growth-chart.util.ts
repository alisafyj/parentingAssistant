/**
 * 生长曲线参考线与指标读取（基于 WHO 标准）
 */
import { GrowthRecord } from '../entities/growth-record.entity';
import {
  buildWhoReferenceLines,
  estimateWhoPercentile,
  resolveWhoGender,
} from './who-growth.util';

export type GrowthMetric = 'weightKg' | 'heightCm' | 'headCircumCm';

export type GrowthPercentileLabel =
  | 'P3'
  | 'P15'
  | 'P50'
  | 'P85'
  | 'P97';

/** @deprecated 仅保留单测兼容，请使用 WHO 工具 */
export function referenceValue(
  metric: GrowthMetric,
  month: number,
  offset: number,
): number {
  if (metric === 'weightKg') {
    return Number((3.4 + month * 0.72 + offset).toFixed(2));
  }
  if (metric === 'heightCm') {
    return Number((50 + month * 2.55 + offset * 2).toFixed(1));
  }
  return Number((34 + month * 0.95 + offset * 1.2).toFixed(1));
}

/** @deprecated 请使用 buildWhoReferenceLines */
export function buildStaticReferenceLines(
  currentMonth: number,
  metric: GrowthMetric,
): Array<{
  label: 'P15' | 'P50' | 'P85';
  points: Array<{ month: number; value: number }>;
}> {
  const start = Math.max(0, currentMonth - 5);
  const months = Array.from({ length: 6 }, (_, index) => start + index);
  const offsets: Record<'P15' | 'P50' | 'P85', number> = {
    P15: -0.8,
    P50: 0,
    P85: 0.8,
  };
  return (['P15', 'P50', 'P85'] as const).map((label) => ({
    label,
    points: months.map((month) => ({
      month,
      value: referenceValue(metric, month, offsets[label]),
    })),
  }));
}

export function buildWhoChartReferenceLines(input: {
  gender: Parameters<typeof resolveWhoGender>[0];
  metric: GrowthMetric;
  birthDate: string;
  recordDates: string[];
  monthAge: (birthDate: string, recordDate: string) => number;
}): Array<{
  label: GrowthPercentileLabel;
  points: Array<{ month: number; value: number }>;
}> {
  const gender = resolveWhoGender(input.gender);
  const ageMonthsList = input.recordDates.map((date) =>
    input.monthAge(input.birthDate, date),
  );
  const currentMonth = input.monthAge(input.birthDate, new Date().toISOString());
  const rangeStart = Math.max(
    0,
    Math.floor(Math.min(...ageMonthsList, currentMonth) - 1),
  );
  const rangeEnd = Math.min(
    24,
    Math.ceil(Math.max(...ageMonthsList, currentMonth) + 1),
  );
  const months =
    ageMonthsList.length > 0
      ? Array.from(
          { length: rangeEnd - rangeStart + 1 },
          (_, index) => rangeStart + index,
        )
      : Array.from({ length: 7 }, (_, index) => Math.max(0, currentMonth - 3 + index));

  return buildWhoReferenceLines(gender, input.metric, months);
}

export function buildPointPercentile(input: {
  gender: Parameters<typeof resolveWhoGender>[0];
  metric: GrowthMetric;
  ageMonths: number;
  value: number;
}): number {
  return estimateWhoPercentile(
    resolveWhoGender(input.gender),
    input.metric,
    input.ageMonths,
    input.value,
  );
}

export function readMetric(
  record: GrowthRecord,
  metric: GrowthMetric,
): number | null {
  if (metric === 'weightKg') {
    return toNumberOrNull(record.weightKg);
  }
  if (metric === 'heightCm') {
    return toNumberOrNull(record.heightCm);
  }
  return toNumberOrNull(record.headCircumCm);
}

function toNumberOrNull(value?: string | null): number | null {
  if (value === undefined || value === null) {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
