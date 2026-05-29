import {
  estimateFetalWeight,
  formulaDisplayName,
} from './fetal-weight.util';

describe('fetal-weight.util', () => {
  it('Hadlock IV when all four diameters present', () => {
    const result = estimateFetalWeight({
      bpdMm: 72,
      acMm: 250,
      flMm: 52,
      hcMm: 265,
    });
    expect(result.formulaCode).toBe('hadlock_4');
    expect(result.efwGrams).toBeGreaterThan(800);
    expect(result.efwGrams).toBeLessThan(2500);
  });

  it('Hadlock III when AC+FL+BPD without HC', () => {
    const result = estimateFetalWeight({
      bpdMm: 72,
      acMm: 250,
      flMm: 52,
    });
    expect(result.formulaCode).toBe('hadlock_3');
    expect(result.efwGrams).not.toBeNull();
  });

  it('Shepard when only BPD+AC', () => {
    const result = estimateFetalWeight({
      bpdMm: 72,
      acMm: 250,
    });
    expect(result.formulaCode).toBe('shepard');
    expect(result.efwGrams).not.toBeNull();
  });

  it('returns none when insufficient parameters', () => {
    const result = estimateFetalWeight({ bpdMm: 70 });
    expect(result.formulaCode).toBe('none');
    expect(result.efwGrams).toBeNull();
  });

  it('formulaDisplayName covers codes', () => {
    expect(formulaDisplayName('hadlock_4')).toContain('Hadlock');
    expect(formulaDisplayName('none')).toContain('不足');
  });
});
