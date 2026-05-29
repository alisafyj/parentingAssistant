/**
 * 读取 server/content/prenatal 下的孕期内容与待产包清单 JSON。
 */
import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BusinessException } from '../../common/exceptions/business.exception';

export interface PrenatalWeekItem {
  pregnancyWeek: number;
  babyChange: string;
  motherChange: string;
  prepareTask: string;
  safetyTip: string;
  sourceName: string;
  reviewStatus: string;
  sortOrder: number;
}

export interface HospitalBagItem {
  code: string;
  category: string;
  title: string;
  description: string;
  recommendedStartWeek: number;
  required: boolean;
  sourceName: string;
  sortOrder: number;
}

interface PrenatalWeeksFile {
  items: PrenatalWeekItem[];
}

interface HospitalBagFile {
  categories: Array<{ key: string; label: string }>;
  items: HospitalBagItem[];
}

@Injectable()
export class PrenatalContentService {
  private weeksCache: PrenatalWeekItem[] | null = null;
  private bagCache: HospitalBagFile | null = null;

  getWeekContent(pregnancyWeek: number): PrenatalWeekItem {
    const items = this.loadWeeks();
    const item = items.find((row) => row.pregnancyWeek === pregnancyWeek);
    if (!item) {
      throw new BusinessException(404, `未找到第 ${pregnancyWeek} 周孕期内容`);
    }
    return item;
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

  getHospitalBagCategories(): Array<{ key: string; label: string }> {
    return this.loadBag().categories;
  }

  findBagItemByCode(code: string): HospitalBagItem | undefined {
    return this.loadBag().items.find((item) => item.code === code);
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
