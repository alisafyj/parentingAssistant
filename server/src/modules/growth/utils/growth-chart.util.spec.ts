import { buildStaticReferenceLines, referenceValue } from './growth-chart.util';

describe('growth-chart.util', () => {
  it('referenceValue increases with month for weight', () => {
    const m3 = referenceValue('weightKg', 3, 0);
    const m4 = referenceValue('weightKg', 4, 0);
    expect(m4).toBeGreaterThan(m3);
  });

  it('buildStaticReferenceLines returns P15/P50/P85', () => {
    const lines = buildStaticReferenceLines(6, 'heightCm');
    expect(lines).toHaveLength(3);
    expect(lines.map((l) => l.label)).toEqual(['P15', 'P50', 'P85']);
    expect(lines[0].points).toHaveLength(6);
  });
});
