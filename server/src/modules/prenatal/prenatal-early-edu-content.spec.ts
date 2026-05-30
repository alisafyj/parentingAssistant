/**
 * 胎教内容包 JSON 完整性校验（1–40 周铺量）。
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PrenatalEarlyEduFile } from './prenatal-early-edu.types';

describe('prenatal-early-edu.by-week.json', () => {
  const filePath = join(
    process.cwd(),
    'content/prenatal/prenatal-early-edu.by-week.json',
  );

  let file: PrenatalEarlyEduFile;

  beforeAll(() => {
    file = JSON.parse(readFileSync(filePath, 'utf8')) as PrenatalEarlyEduFile;
  });

  it('覆盖孕 1–40 周且周序连续', () => {
    expect(file.contentVersion).toBe('edu-1-40');
    expect(file.items).toHaveLength(40);
    const weeks = file.items.map((row) => row.pregnancyWeek).sort((a, b) => a - b);
    expect(weeks).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
  });

  it('1–15 周每周至少 1 条活动', () => {
    for (let week = 1; week <= 15; week += 1) {
      const item = file.items.find((row) => row.pregnancyWeek === week);
      expect(item?.activities.length).toBeGreaterThanOrEqual(1);
      expect(item?.reviewStatus).toBe('approved');
    }
  });

  it('16–27 周每周 1–2 条活动', () => {
    for (let week = 16; week <= 27; week += 1) {
      const item = file.items.find((row) => row.pregnancyWeek === week);
      const count = item?.activities.length ?? 0;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(2);
    }
  });

  it('28–40 周每周至少 2 条活动', () => {
    for (let week = 28; week <= 40; week += 1) {
      const item = file.items.find((row) => row.pregnancyWeek === week);
      expect(item?.activities.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('每条活动含 type、aiPrompt 与独立封面路径（文件名=code）', () => {
    for (const item of file.items) {
      for (const activity of item.activities) {
        expect(activity.type).toBeTruthy();
        expect(activity.aiPrompt).toContain(activity.title);
        expect(activity.coverImage).toBe(
          `/assets/content/prenatal/edu/${activity.code}.png`,
        );
      }
    }
  });

  it('第 8 周为早孕期主题而非「28 周起」引导', () => {
    const week8 = file.items.find((row) => row.pregnancyWeek === 8);
    expect(week8?.theme).toMatch(/早孕|不适/);
    expect(week8?.theme).not.toMatch(/28 周起/);
  });
});
