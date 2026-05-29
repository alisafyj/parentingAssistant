/**
 * AI 预设问题内容包读取与按宝宝模式组装下发视图。
 */
import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BusinessException } from '../../common/exceptions/business.exception';
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyService } from '../baby/baby.service';

export interface AiPresetCategoryView {
  key: string;
  label: string;
  icon?: string;
  questions: string[];
}

export interface AiPresetQuestionsView {
  profileMode: 'born' | 'due';
  babyLabel: string;
  categories: AiPresetCategoryView[];
}

interface AiPresetQuestionsFile {
  reviewStatus: ContentReviewStatus | string;
  categories: AiPresetCategoryView[];
}

@Injectable()
export class AiPresetContentService {
  private prenatalCache: AiPresetQuestionsFile | null = null;
  private bornCache: AiPresetQuestionsFile | null = null;

  constructor(private readonly babyService: BabyService) {}

  async getPresetQuestionsForUser(
    userId: string,
    babyId?: string,
  ): Promise<AiPresetQuestionsView> {
    const baby = babyId
      ? await this.babyService.assertUserCanAccessBaby(babyId, userId)
      : await this.babyService.getDefaultBabyForUser(userId);

    const isDue = !baby.birthDate && Boolean(baby.expectedDate);
    if (isDue) {
      const status = computeDueDateStatus(baby.expectedDate!);
      return {
        profileMode: 'due',
        babyLabel: buildDueAgeLabel(status),
        categories: this.loadPrenatalCategories(),
      };
    }

    const weekAge = baby.birthDate
      ? computeWeekAge(baby.birthDate)
      : { weekNumber: 0, dayInWeek: 0, daysSinceBirth: 0 };
    return {
      profileMode: 'born',
      babyLabel: `宝宝第 ${weekAge.weekNumber} 周啦！`,
      categories: this.loadBornCategories(weekAge.weekNumber),
    };
  }

  private loadPrenatalCategories(): AiPresetCategoryView[] {
    const file = this.readPresetFile('ai-preset-questions.prenatal.json', 'prenatal');
    this.assertApproved(file);
    return file.categories;
  }

  private loadBornCategories(_weekNumber: number): AiPresetCategoryView[] {
    const file = this.readPresetFile('ai-preset-questions.born.json', 'born');
    this.assertApproved(file);
    return file.categories;
  }

  private assertApproved(file: AiPresetQuestionsFile): void {
    if (file.reviewStatus !== ContentReviewStatus.APPROVED) {
      throw new BusinessException(500, 'AI 预设问题内容未通过审核');
    }
    if (!file.categories?.length) {
      throw new BusinessException(500, 'AI 预设问题内容为空');
    }
  }

  private readPresetFile(
    filename: string,
    kind: 'prenatal' | 'born',
  ): AiPresetQuestionsFile {
    const cache = kind === 'prenatal' ? this.prenatalCache : this.bornCache;
    if (cache) {
      return cache;
    }
    const path = join(process.cwd(), 'content/ai', filename);
    try {
      const parsed = JSON.parse(readFileSync(path, 'utf8')) as AiPresetQuestionsFile;
      if (kind === 'prenatal') {
        this.prenatalCache = parsed;
      } else {
        this.bornCache = parsed;
      }
      return parsed;
    } catch {
      throw new BusinessException(500, `AI 预设问题内容包读取失败：${filename}`);
    }
  }
}
