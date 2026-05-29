/**
 * 胎儿体重估算（Hadlock / Shepard），输入径线为 mm
 */
export type FetalWeightFormulaCode =
  | 'hadlock_4'
  | 'hadlock_3'
  | 'shepard'
  | 'none';

export interface FetalBiometryInput {
  bpdMm?: number | null;
  acMm?: number | null;
  flMm?: number | null;
  hcMm?: number | null;
}

export interface FetalWeightEstimate {
  efwGrams: number | null;
  formulaCode: FetalWeightFormulaCode;
}

function toCm(mm: number): number {
  return mm / 10;
}

function roundGrams(value: number): number {
  return Math.max(0, Math.round(value));
}

/** Hadlock 4：BPD + AC + FL + HC（cm） */
function hadlock4(input: FetalBiometryInput): number | null {
  const { bpdMm, acMm, flMm, hcMm } = input;
  if (!bpdMm || !acMm || !flMm || !hcMm) {
    return null;
  }
  const bpd = toCm(bpdMm);
  const ac = toCm(acMm);
  const fl = toCm(flMm);
  const hc = toCm(hcMm);
  const log10Efw =
    1.3596 -
    0.00386 * ac * fl +
    0.0064 * hc +
    0.00061 * bpd * ac +
    0.0424 * ac +
    0.174 * fl;
  return roundGrams(10 ** log10Efw);
}

/** Hadlock 3：BPD + AC + FL（cm） */
function hadlock3(input: FetalBiometryInput): number | null {
  const { bpdMm, acMm, flMm } = input;
  if (!bpdMm || !acMm || !flMm) {
    return null;
  }
  const bpd = toCm(bpdMm);
  const ac = toCm(acMm);
  const fl = toCm(flMm);
  const log10Efw =
    1.335 - 0.0034 * ac * fl + 0.0316 * bpd + 0.0457 * ac + 0.1623 * fl;
  return roundGrams(10 ** log10Efw);
}

/** Shepard：BPD + AC（cm） */
function shepard(input: FetalBiometryInput): number | null {
  const { bpdMm, acMm } = input;
  if (!bpdMm || !acMm) {
    return null;
  }
  const bpd = toCm(bpdMm);
  const ac = toCm(acMm);
  const log10Efw = 1.2508 + 0.166 * bpd + 0.046 * ac - 0.002646 * ac * bpd;
  return roundGrams(10 ** log10Efw);
}

/**
 * 按参数可用性选择公式：Hadlock4 > Hadlock3 > Shepard
 */
export function estimateFetalWeight(
  input: FetalBiometryInput,
): FetalWeightEstimate {
  const from4 = hadlock4(input);
  if (from4 !== null) {
    return { efwGrams: from4, formulaCode: 'hadlock_4' };
  }
  const from3 = hadlock3(input);
  if (from3 !== null) {
    return { efwGrams: from3, formulaCode: 'hadlock_3' };
  }
  const fromShepard = shepard(input);
  if (fromShepard !== null) {
    return { efwGrams: fromShepard, formulaCode: 'shepard' };
  }
  return { efwGrams: null, formulaCode: 'none' };
}

export function formulaDisplayName(code: FetalWeightFormulaCode): string {
  switch (code) {
    case 'hadlock_4':
      return 'Hadlock IV（BPD+AC+FL+HC）';
    case 'hadlock_3':
      return 'Hadlock III（BPD+AC+FL）';
    case 'shepard':
      return 'Shepard（BPD+AC）';
    default:
      return '参数不足，未估算体重';
  }
}
