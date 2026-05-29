/**
 * 孕期 B 超记录：估重 + 百分位计算（纯函数，便于单测）
 */
import {
  estimateFetalPercentile,
  type FetalGrowthMetric,
} from './fetal-growth-standards.util';
import {
  estimateFetalWeight,
  type FetalBiometryInput,
  type FetalWeightFormulaCode,
} from './fetal-weight.util';

export interface PrenatalUltrasoundComputed {
  efwGrams: number | null;
  formulaCode: FetalWeightFormulaCode;
  efwPercentile: number | null;
  bpdPercentile: number | null;
  acPercentile: number | null;
  flPercentile: number | null;
  hcPercentile: number | null;
}

function metricPercentile(
  metric: FetalGrowthMetric,
  pregnancyWeek: number,
  pregnancyDay: number,
  valueMm: number | null | undefined,
): number | null {
  if (valueMm == null || Number.isNaN(valueMm)) {
    return null;
  }
  return estimateFetalPercentile(metric, pregnancyWeek, pregnancyDay, valueMm);
}

export function computePrenatalUltrasoundMetrics(input: {
  pregnancyWeek: number;
  pregnancyDay: number;
  biometry: FetalBiometryInput;
}): PrenatalUltrasoundComputed {
  const { pregnancyWeek, pregnancyDay } = input;
  const weight = estimateFetalWeight(input.biometry);
  const efwPercentile =
    weight.efwGrams != null
      ? estimateFetalPercentile(
          'efwGrams',
          pregnancyWeek,
          pregnancyDay,
          weight.efwGrams,
        )
      : null;

  return {
    efwGrams: weight.efwGrams,
    formulaCode: weight.formulaCode,
    efwPercentile,
    bpdPercentile: metricPercentile(
      'bpdMm',
      pregnancyWeek,
      pregnancyDay,
      input.biometry.bpdMm ?? null,
    ),
    acPercentile: metricPercentile(
      'acMm',
      pregnancyWeek,
      pregnancyDay,
      input.biometry.acMm ?? null,
    ),
    flPercentile: metricPercentile(
      'flMm',
      pregnancyWeek,
      pregnancyDay,
      input.biometry.flMm ?? null,
    ),
    hcPercentile: metricPercentile(
      'hcMm',
      pregnancyWeek,
      pregnancyDay,
      input.biometry.hcMm ?? null,
    ),
  };
}
