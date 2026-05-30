/**
 * 胎教内容包工具单测。
 */
import {
  assertApprovedEduWeekItem,
  inferPrenatalEduActivityType,
  toPrenatalEduPlanView,
} from './prenatal-early-edu.util';
import type { PrenatalEduWeekItemRaw } from './prenatal-early-edu.types';

describe('prenatal-early-edu.util', () => {
  const sample: PrenatalEduWeekItemRaw = {
    pregnancyWeek: 28,
    theme: '建立温和的声音节奏',
    sourceName: '测试来源',
    reviewStatus: 'approved',
    activities: [
      {
        code: 'prenatal_edu_w28_music',
        title: '轻柔音乐 5 分钟',
        durationMin: 5,
        steps: ['步骤一'],
        safetyNote: '注意安全',
      },
    ],
  };

  it('审核通过项可转为计划视图', () => {
    assertApprovedEduWeekItem(sample);
    const view = toPrenatalEduPlanView(sample);
    expect(view.pregnancyWeek).toBe(28);
    expect(view.theme).toBe('建立温和的声音节奏');
    expect(view.activities[0].sourceName).toBe('测试来源');
    expect(view.activities[0].code).toBe('prenatal_edu_w28_music');
    expect(view.activities[0].type).toBe('music');
    expect(view.themeDescription).toContain('建立温和的声音节奏');
  });

  it('可按 code 推断活动类型', () => {
    expect(
      inferPrenatalEduActivityType({
        code: 'prenatal_edu_w30_partner',
        title: '家人低声说话',
      }),
    ).toBe('partner');
  });

  it('未审核项抛出错误', () => {
    expect(() =>
      assertApprovedEduWeekItem({ ...sample, reviewStatus: 'draft' }),
    ).toThrow(/未审核通过/);
  });
});
