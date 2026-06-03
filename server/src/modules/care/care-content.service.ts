/**
 * 读取 server/content/care 护理专题 JSON 内容包
 */
import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { BusinessException } from '../../common/exceptions/business.exception';
import type {
  CareAudience,
  CareTopicRaw,
  CareTopicsFile,
} from './care.types';

@Injectable()
export class CareContentService {
  private cache: CareTopicsFile | null = null;

  getFile(): CareTopicsFile {
    if (this.cache) {
      return this.cache;
    }
    const path = join(
      process.cwd(),
      'content',
      'care',
      'care-topics.phase1.json',
    );
    const raw = readFileSync(path, 'utf8');
    this.cache = JSON.parse(raw) as CareTopicsFile;
    return this.cache;
  }

  listPublished(audience?: CareAudience): CareTopicRaw[] {
    return this.getFile().topics.filter((topic) => {
      if (audience && topic.audience !== audience) {
        return false;
      }
      return CareContentService.isPublished(topic);
    });
  }

  getByCode(code: string): CareTopicRaw {
    const topic = this.getFile().topics.find((item) => item.code === code);
    if (!topic || !CareContentService.isPublished(topic)) {
      throw new BusinessException(404, '照护专题不存在');
    }
    return topic;
  }

  getCategoryLabel(audience: CareAudience, category: string): string {
    const map = this.getFile().categories[audience];
    return map[category] ?? category;
  }

  /** 供 AI 注入的专题上下文（仅已发布） */
  buildAiContextBlock(code: string): string {
    const topic = this.getByCode(code);
    const sections = topic.sections
      .map((s) => `## ${s.heading}\n${s.body}`)
      .join('\n\n');
    const safety = topic.safetyNotes.map((n) => `- ${n}`).join('\n');
    return [
      `【照护专题：${topic.title}】`,
      topic.summary,
      sections,
      '安全提示：',
      safety,
      topic.disclaimer,
      '回答须严格基于以上内容，不得编造未出现的操作步骤或用药建议。',
    ].join('\n');
  }

  static isPublished(topic: CareTopicRaw): boolean {
    return (
      topic.status === 'published' &&
      topic.reviewStatus === ContentReviewStatus.APPROVED
    );
  }

  static matchesBabyWeek(topic: CareTopicRaw, weekNumber: number): boolean {
    const min = topic.minWeek ?? 0;
    const max = topic.maxWeek ?? 52;
    return weekNumber >= min && weekNumber <= max;
  }

  static matchesPregnancyWeek(
    topic: CareTopicRaw,
    pregnancyWeek: number,
  ): boolean {
    const min = topic.minPregnancyWeek ?? 1;
    const max = topic.maxPregnancyWeek ?? 40;
    return pregnancyWeek >= min && pregnancyWeek <= max;
  }
}
