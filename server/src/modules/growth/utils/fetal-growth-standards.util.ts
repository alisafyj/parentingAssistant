/**
 * 中国胎儿生长参考表读取与百分位插值（孕期 B 超科普用）
 */
import * as fs from 'fs';
import * as path from 'path';

export type FetalGrowthMetric = 'efwGrams' | 'bpdMm' | 'acMm' | 'flMm' | 'hcMm';

interface PercentileTriple {
  p10: number;
  p50: number;
  p90: number;
}

interface FetalWeekStandards {
  pregnancyWeek: number;
  efwGrams: PercentileTriple;
  bpdMm: PercentileTriple;
  acMm: PercentileTriple;
  flMm: PercentileTriple;
  hcMm: PercentileTriple;
}

interface FetalGrowthStandardsFile {
  version: string;
  contentVersion: string;
  sourceName: string;
  sourceUrl?: string;
  weeks: FetalWeekStandards[];
}

const PERCENTILE_NUMBERS = [10, 50, 90] as const;

let cachedStandards: FetalGrowthStandardsFile | null = null;

function loadStandards(): FetalGrowthStandardsFile {
  if (cachedStandards) {
    return cachedStandards;
  }
  const filePath = path.join(
    process.cwd(),
    'content/prenatal/fetal-growth-standards.zh.json',
  );
  const raw = fs.readFileSync(filePath, 'utf8');
  cachedStandards = JSON.parse(raw) as FetalGrowthStandardsFile;
  return cachedStandards;
}

/** 供单测重置缓存 */
export function resetFetalGrowthStandardsCache(): void {
  cachedStandards = null;
}

function interpolateTriple(
  lower: PercentileTriple,
  upper: PercentileTriple,
  ratio: number,
): PercentileTriple {
  return {
    p10: lower.p10 + (upper.p10 - lower.p10) * ratio,
    p50: lower.p50 + (upper.p50 - lower.p50) * ratio,
    p90: lower.p90 + (upper.p90 - lower.p90) * ratio,
  };
}

function resolveWeekStandards(gestationalWeeks: number): PercentileTriple | null {
  const data = loadStandards();
  const weeks = data.weeks;
  if (weeks.length === 0) {
    return null;
  }
  const minWeek = weeks[0].pregnancyWeek;
  const maxWeek = weeks[weeks.length - 1].pregnancyWeek;
  const clamped = Math.max(minWeek, Math.min(maxWeek, gestationalWeeks));
  const lowerWeek = Math.floor(clamped);
  const upperWeek = Math.ceil(clamped);
  const lower = weeks.find((w) => w.pregnancyWeek === lowerWeek);
  const upper = weeks.find((w) => w.pregnancyWeek === upperWeek);
  if (!lower || !upper) {
    return null;
  }
  if (lowerWeek === upperWeek) {
    return lower.efwGrams;
  }
  const ratio = clamped - lowerWeek;
  return interpolateTriple(lower.efwGrams, upper.efwGrams, ratio);
}

function resolveMetricTriple(
  metric: FetalGrowthMetric,
  gestationalWeeks: number,
): PercentileTriple | null {
  const data = loadStandards();
  const weeks = data.weeks;
  if (weeks.length === 0) {
    return null;
  }
  const minWeek = weeks[0].pregnancyWeek;
  const maxWeek = weeks[weeks.length - 1].pregnancyWeek;
  const clamped = Math.max(minWeek, Math.min(maxWeek, gestationalWeeks));
  const lowerWeek = Math.floor(clamped);
  const upperWeek = Math.ceil(clamped);
  const lower = weeks.find((w) => w.pregnancyWeek === lowerWeek);
  const upper = weeks.find((w) => w.pregnancyWeek === upperWeek);
  if (!lower || !upper) {
    return null;
  }
  if (lowerWeek === upperWeek) {
    return lower[metric];
  }
  const ratio = clamped - lowerWeek;
  return interpolateTriple(lower[metric], upper[metric], ratio);
}

/** 孕周 + 天 → 小数年齡（周） */
export function toGestationalWeeks(
  pregnancyWeek: number,
  pregnancyDay: number,
): number {
  const day = Math.max(0, Math.min(6, pregnancyDay));
  return pregnancyWeek + day / 7;
}

export function getReferenceWeightGrams(
  pregnancyWeek: number,
  pregnancyDay: number,
): { p10Grams: number; p50Grams: number; p90Grams: number } | null {
  const ga = toGestationalWeeks(pregnancyWeek, pregnancyDay);
  const triple = resolveWeekStandards(ga);
  if (!triple) {
    return null;
  }
  return {
    p10Grams: Math.round(triple.p10),
    p50Grams: Math.round(triple.p50),
    p90Grams: Math.round(triple.p90),
  };
}

export function estimateFetalPercentile(
  metric: FetalGrowthMetric,
  pregnancyWeek: number,
  pregnancyDay: number,
  value: number,
): number | null {
  const ga = toGestationalWeeks(pregnancyWeek, pregnancyDay);
  const triple = resolveMetricTriple(metric, ga);
  if (!triple) {
    return null;
  }
  const curveValues = PERCENTILE_NUMBERS.map((key) => triple[`p${key}` as 'p10']);

  if (value <= curveValues[0]) {
    return Math.max(1, Math.round((value / curveValues[0]) * 10));
  }
  if (value >= curveValues[2]) {
    return Math.min(
      99,
      Math.round(90 + ((value - curveValues[2]) / curveValues[2]) * 9),
    );
  }

  for (let index = 0; index < curveValues.length - 1; index += 1) {
    const lower = curveValues[index];
    const upper = curveValues[index + 1];
    if (value >= lower && value <= upper) {
      const ratio = (value - lower) / Math.max(upper - lower, 0.0001);
      return Math.round(
        PERCENTILE_NUMBERS[index] +
          ratio *
            (PERCENTILE_NUMBERS[index + 1] - PERCENTILE_NUMBERS[index]),
      );
    }
  }
  return 50;
}

export function getStandardsMeta(): {
  version: string;
  contentVersion: string;
  sourceName: string;
  sourceUrl?: string;
} {
  const data = loadStandards();
  return {
    version: data.version,
    contentVersion: data.contentVersion,
    sourceName: data.sourceName,
    sourceUrl: data.sourceUrl,
  };
}
