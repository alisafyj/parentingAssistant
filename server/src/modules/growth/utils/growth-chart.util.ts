/**
 * 生长曲线参考线与指标读取
 */
import { GrowthRecord } from '../entities/growth-record.entity';

export type GrowthMetric = 'weightKg' | 'heightCm' | 'headCircumCm';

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
