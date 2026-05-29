/**
 * 读取 server/content/prenatal 下的孕期内容与待产包清单 JSON。
 */
import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BusinessException } from '../../common/exceptions/business.exception';
import type { PrenatalWeekItemRaw } from './prenatal-week.types';
import {
  assertApprovedWeekItem,
  toPrenatalWeekDetailView,
} from './prenatal-week-content.util';

export type PrenatalWeekItem = PrenatalWeekItemRaw;

export interface HospitalBagCategoryMeta {
  key: string;
  label: string;
  description?: string;
  icon?: string;
}

export interface HospitalBagItem {
  code: string;
  category: string;
  title: string;
  description: string;
  /** 建议数量或规格说明 */
  quantityHint?: string;
  /** 打包与使用小贴士 */
  tips?: string[];
  recommendedStartWeek: number;
  required: boolean;
  sourceName: string;
  sortOrder: number;
}

export interface HospitalBagIntro {
  title: string;
  subtitle: string;
  tips: string[];
}

interface PrenatalWeeksFile {
  items: PrenatalWeekItem[];
}

interface HospitalBagFile {
  intro?: HospitalBagIntro;
  categories: HospitalBagCategoryMeta[];
  items: HospitalBagItem[];
}

@Injectable()
export class PrenatalContentService {
  private weeksCache: PrenatalWeekItem[] | null = null;
  private bagCache: HospitalBagFile | null = null;

  getWeekContent(pregnancyWeek: number): PrenatalWeekItem {
    const item = this.findWeekRaw(pregnancyWeek);
    if (!item) {
      throw new BusinessException(404, `未找到第 ${pregnancyWeek} 周孕期内容`);
    }
    try {
      assertApprovedWeekItem(item);
    } catch {
      throw new BusinessException(404, `未找到第 ${pregnancyWeek} 周孕期内容`);
    }
    return item;
  }

  getWeekDetail(babyId: string, pregnancyWeek: number) {
    const item = this.getWeekContent(pregnancyWeek);
    return toPrenatalWeekDetailView(babyId, item);
  }

  /** 成长模块孕期关注点（由周内容派生，避免重复维护） */
  /** 早教 Tab 胎教计划（只读展示，无打卡） */
  getPrenatalEduPlan(pregnancyWeek: number): {
    pregnancyWeek: number;
    theme: string;
    activities: Array<{
      code: string;
      title: string;
      durationMin: number;
      steps: string[];
      safetyNote: string;
      sourceName: string;
    }>;
  } {
    const item = this.getWeekContentOrFallback(pregnancyWeek);
    const week = item.pregnancyWeek;
    return {
      pregnancyWeek: week,
      theme: `第 ${week} 周 · 温柔陪伴的胎教时光`,
      activities: [
        {
          code: `prenatal_edu_w${week}_music`,
          title: '轻柔音乐 5 分钟',
          durationMin: 5,
          steps: [
            '选择舒缓、音量适中的音乐',
            '在安静环境中放松聆听，可轻抚腹部',
            '如有不适请立即停止',
          ],
          safetyNote: '避免长时间高音量贴近腹部。',
          sourceName: item.sourceName,
        },
        {
          code: `prenatal_edu_w${week}_talk`,
          title: '与宝宝轻声说话',
          durationMin: 3,
          steps: [
            '放慢语速，用温和语气朗读或哼唱',
            '可重复简单的问候语',
            '保持环境安静舒适',
          ],
          safetyNote: '胎教以放松舒适为原则，切忌过度刺激。',
          sourceName: item.sourceName,
        },
      ],
    };
  }

  getWeekConcerns(pregnancyWeek: number): {
    pregnancyWeek: number;
    feeding: Array<{ title: string; body: string; aiPrompt?: string }>;
    sleep: Array<{ title: string; body: string; aiPrompt?: string }>;
    growth: Array<{ title: string; body: string; aiPrompt?: string }>;
  } {
    const item = this.getWeekContent(pregnancyWeek);
    const week = item.pregnancyWeek;
    const mk = (title: string, body: string, aiPrompt: string) => ({
      title,
      body,
      aiPrompt,
    });
    return {
      pregnancyWeek: week,
      feeding: [
        mk(
          '新生儿喂养预习',
          '宝宝出生后，可按医生与喂养方式记录喂奶；当前可先了解母乳喂养或配方奶的基础准备。',
          `怀孕第 ${week} 周，出生后喂养方面有哪些科普需要提前了解？`,
        ),
      ],
      sleep: [
        mk(
          '睡眠与安全睡姿',
          '了解新生儿安全睡眠环境（仰睡、硬质床面、避免松软被褥）有助于产后过渡。',
          `怀孕第 ${week} 周，孕期睡眠和新生儿睡眠安全有哪些科普参考？`,
        ),
      ],
      growth: [
        mk(
          '本周身体变化',
          item.motherChange,
          `怀孕第 ${week} 周，妈妈身体常见变化有哪些需要注意的科普信息？`,
        ),
        mk(
          '宝宝发育参考',
          item.babyChange,
          `怀孕第 ${week} 周，胎儿发育有哪些常见的科普描述？`,
        ),
      ],
    };
  }

  getWeekContentOrFallback(pregnancyWeek: number | null): PrenatalWeekItem {
    if (pregnancyWeek && pregnancyWeek >= 1 && pregnancyWeek <= 40) {
      return this.getWeekContent(pregnancyWeek);
    }
    return this.getWeekContent(20);
  }

  listHospitalBagItems(): HospitalBagItem[] {
    return [...this.loadBag().items].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getHospitalBagIntro(): HospitalBagIntro {
    const intro = this.loadBag().intro;
    if (intro) {
      return intro;
    }
    return {
      title: '入院待产包清单',
      subtitle: '建议孕 28 周起分批准备，入院前与医院清单核对。',
      tips: [
        '必带项标注「必带」，可按医院要求增减。',
        '证件类建议原件+复印件分袋存放。',
      ],
    };
  }

  getHospitalBagCategories(): HospitalBagCategoryMeta[] {
    return this.loadBag().categories;
  }

  findBagItemByCode(code: string): HospitalBagItem | undefined {
    return this.loadBag().items.find((item) => item.code === code);
  }

  private findWeekRaw(pregnancyWeek: number): PrenatalWeekItem | undefined {
    return this.loadWeeks().find((row) => row.pregnancyWeek === pregnancyWeek);
  }

  private loadWeeks(): PrenatalWeekItem[] {
    if (this.weeksCache) {
      return this.weeksCache;
    }
    const file = this.readJson<PrenatalWeeksFile>('prenatal-weeks.1-40.json');
    this.weeksCache = file.items;
    return this.weeksCache;
  }

  private loadBag(): HospitalBagFile {
    if (this.bagCache) {
      return this.bagCache;
    }
    this.bagCache = this.readJson<HospitalBagFile>('hospital-bag-checklist.json');
    return this.bagCache;
  }

  private readJson<T>(filename: string): T {
    const path = join(process.cwd(), 'content/prenatal', filename);
    try {
      return JSON.parse(readFileSync(path, 'utf8')) as T;
    } catch {
      throw new BusinessException(500, `孕期内容包读取失败：${filename}`);
    }
  }
}
