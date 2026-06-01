/**
 * 读取 server/content/prenatal 下的孕期内容与待产包清单 JSON。
 */
import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BusinessException } from '../../common/exceptions/business.exception';
import type {
  PrenatalEarlyEduFile,
  PrenatalEduPlanView,
  PrenatalEduWeekItemRaw,
} from './prenatal-early-edu.types';
import {
  assertApprovedEduWeekItem,
  buildDefaultEduAiPrompt,
  toPrenatalEduPlanView,
} from './prenatal-early-edu.util';
import type {
  PrenatalEduActivityDetailView,
  PrenatalEduSummaryView,
} from './prenatal-early-edu.types';
import type { PrenatalWeekItemRaw } from './prenatal-week.types';
import {
  assertApprovedWeekItem,
  toPrenatalWeekDetailView,
} from './prenatal-week-content.util';

/** 胎教内容包覆盖孕 1–40 周（见 prenatal-early-edu.by-week.json） */
const PRENATAL_EDU_MIN_WEEK = 1;
const PRENATAL_EDU_MAX_WEEK = 40;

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
  private eduWeeksCache: PrenatalEduWeekItemRaw[] | null = null;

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

  /** 早教 Tab 胎教计划（只读展示，无打卡）；1–40 周读内容包 */
  getPrenatalEduPlan(pregnancyWeek: number): PrenatalEduPlanView {
    const week = PrenatalContentService.clampPregnancyWeek(pregnancyWeek);

    const eduItem = this.findEduWeekRaw(week);
    if (eduItem) {
      try {
        assertApprovedEduWeekItem(eduItem);
        return toPrenatalEduPlanView(eduItem);
      } catch {
        /* 未审核通过时走模板兜底 */
      }
    }

    return PrenatalContentService.buildFallbackEduPlan(week);
  }

  getPrenatalEduSummary(pregnancyWeek: number): PrenatalEduSummaryView {
    const plan = this.getPrenatalEduPlan(pregnancyWeek);
    return {
      pregnancyWeek: plan.pregnancyWeek,
      theme: plan.theme,
      themeDescription: plan.themeDescription,
      activityCount: plan.activities.length,
    };
  }

  getPrenatalEduActivityByCode(code: string): PrenatalEduActivityDetailView {
    const normalized = code.trim();
    if (!normalized) {
      throw new Error('胎教活动 code 不能为空');
    }

    for (const weekItem of this.loadEduWeeks()) {
      const raw = weekItem.activities.find((row) => row.code === normalized);
      if (!raw) {
        continue;
      }
      const plan = toPrenatalEduPlanView(weekItem);
      const activity = plan.activities.find((row) => row.code === normalized);
      if (!activity) {
        continue;
      }
      return {
        ...activity,
        pregnancyWeek: plan.pregnancyWeek,
        theme: plan.theme,
        themeDescription: plan.themeDescription,
        sourceUrl: weekItem.sourceUrl,
      };
    }

    const introMatch = normalized.match(/^prenatal_edu_w(\d+)_intro$/);
    if (introMatch) {
      const week = Number(introMatch[1]);
      const plan = this.getPrenatalEduPlan(week);
      const activity = plan.activities.find((row) => row.code === normalized);
      if (activity) {
        return {
          ...activity,
          pregnancyWeek: plan.pregnancyWeek,
          theme: plan.theme,
          themeDescription: plan.themeDescription,
        };
      }
    }

    throw new Error(`未找到胎教活动：${normalized}`);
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
          '第一口奶的准备',
          '提前了解母乳、配方奶或混合喂养的基础选择；出生后以医院与医生指导为准，不必在孕期提前做唯一决定。',
          `怀孕第 ${week} 周，新生儿第一口奶和喂养方式有哪些科普需要提前了解？`,
        ),
        mk(
          '饱足信号怎么观察',
          '出生后可结合吃奶节奏、尿布数量、精神状态与体重随访来判断趋势，避免只凭单次哭闹判断是否吃饱。',
          `怀孕第 ${week} 周，出生后如何观察新生儿吃奶和饱足信号？`,
        ),
      ],
      sleep: [
        mk(
          '安全睡眠环境',
          '提前准备独立、平整、相对硬的睡眠表面，避免松软被褥、枕头和毛绒玩具；睡眠姿势以权威儿科建议为准。',
          `怀孕第 ${week} 周，新生儿安全睡眠环境有哪些科普参考？`,
        ),
        mk(
          '夜间照护分工',
          '可以和家人提前约定夜间换尿布、拍嗝、记录和安抚的分工，降低出生后手忙脚乱的概率。',
          `怀孕第 ${week} 周，家人如何提前规划新生儿夜间照护分工？`,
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

  private findEduWeekRaw(
    pregnancyWeek: number,
  ): PrenatalEduWeekItemRaw | undefined {
    return this.loadEduWeeks().find(
      (row) => row.pregnancyWeek === pregnancyWeek,
    );
  }

  private loadEduWeeks(): PrenatalEduWeekItemRaw[] {
    if (this.eduWeeksCache) {
      return this.eduWeeksCache;
    }
    const file = this.readJson<PrenatalEarlyEduFile>(
      'prenatal-early-edu.by-week.json',
    );
    this.eduWeeksCache = file.items;
    return this.eduWeeksCache;
  }

  private static clampPregnancyWeek(week: number): number {
    if (!Number.isFinite(week)) {
      return 20;
    }
    return Math.min(
      PRENATAL_EDU_MAX_WEEK,
      Math.max(PRENATAL_EDU_MIN_WEEK, Math.floor(week)),
    );
  }

  /** 内容包缺失或未审核时的兜底 */
  private static buildFallbackEduPlan(pregnancyWeek: number): PrenatalEduPlanView {
    const sourceName = 'ACOG / NHS / WHO 公开资料改写';
    const theme = `第 ${pregnancyWeek} 周 · 温柔陪伴的胎教时光`;
    const musicTitle = '轻柔音乐 5 分钟';
    const talkTitle = '与宝宝轻声说话';
    return {
      pregnancyWeek,
      theme,
      themeDescription: `本周主题：${theme}。以下为放松身心的轻量陪伴活动，无需打卡。`,
      activities: [
        {
          code: `prenatal_edu_w${pregnancyWeek}_music`,
          type: 'music',
          title: musicTitle,
          durationMin: 5,
          steps: [
            '选择舒缓、音量适中的音乐',
            '在安静环境中放松聆听，可轻抚腹部',
            '如有不适请立即停止',
          ],
          safetyNote: '避免长时间高音量贴近腹部。',
          sourceName,
          aiPrompt: buildDefaultEduAiPrompt(pregnancyWeek, musicTitle),
          partnerFriendly: false,
        },
        {
          code: `prenatal_edu_w${pregnancyWeek}_talk`,
          type: 'language',
          title: talkTitle,
          durationMin: 3,
          steps: [
            '放慢语速，用温和语气朗读或哼唱',
            '可重复简单的问候语',
            '保持环境安静舒适',
          ],
          safetyNote: '胎教以放松舒适为原则，切忌过度刺激。',
          sourceName,
          aiPrompt: buildDefaultEduAiPrompt(pregnancyWeek, talkTitle),
          partnerFriendly: false,
        },
      ],
    };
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
