/**
 * 护理专题业务：列表、详情、本周推荐
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { computeDueDateStatus } from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyService } from '../baby/baby.service';
import { Game } from '../education/entities/game.entity';
import { GameStatus } from '../education/enums/game-status.enum';
import { CareContentService } from './care-content.service';
import type {
  CareAudience,
  CareRelatedGame,
  CareTopicDetailView,
  CareTopicListItem,
  CareTopicRaw,
  CareWeeklyTipView,
} from './care.types';
import { ListCareTopicsQueryDto } from './dto/list-care-topics-query.dto';
import { WeeklyPicksQueryDto } from './dto/weekly-picks-query.dto';

@Injectable()
export class CareService {
  constructor(
    private readonly content: CareContentService,
    private readonly babyService: BabyService,
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
  ) {}

  async listTopics(
    query: ListCareTopicsQueryDto,
    userId?: string,
  ): Promise<{
    list: CareTopicListItem[];
    total: number;
    page: number;
    pageSize: number;
    categories: Record<string, string>;
    weeklyPickCodes: string[];
  }> {
    const weekCtx = await this.resolveWeekContext(
      query.audience,
      query.babyId,
      userId,
      query.weekNumber,
      query.pregnancyWeek,
    );

    let items = this.content
      .listPublished(query.audience)
      .filter((topic) => this.matchesAudienceWeek(topic, weekCtx));

    if (query.category) {
      items = items.filter((topic) => topic.category === query.category);
    }

    const weeklyPicks = this.pickWeeklyTopics(
      items,
      query.audience,
      weekCtx,
      3,
    );
    const weeklyCodes = new Set(weeklyPicks.map((t) => t.code));

    items.sort((a, b) => {
      const aPick = weeklyCodes.has(a.code) ? 0 : 1;
      const bPick = weeklyCodes.has(b.code) ? 0 : 1;
      if (aPick !== bPick) {
        return aPick - bPick;
      }
      return (b.priority ?? 0) - (a.priority ?? 0);
    });

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const start = (page - 1) * pageSize;
    const slice = items.slice(start, start + pageSize);

    return {
      list: slice.map((topic) =>
        this.toListItem(topic, weekCtx, weeklyCodes.has(topic.code)),
      ),
      total: items.length,
      page,
      pageSize,
      categories: this.content.getFile().categories[query.audience],
      weeklyPickCodes: weeklyPicks.map((t) => t.code),
    };
  }

  async getTopicDetail(
    code: string,
    userId?: string,
    babyId?: string,
    weekNumber?: number,
    pregnancyWeek?: number,
  ): Promise<CareTopicDetailView> {
    const topic = this.content.getByCode(code);
    const weekCtx = await this.resolveWeekContext(
      topic.audience,
      babyId,
      userId,
      weekNumber,
      pregnancyWeek,
    );
    const relatedGames = await this.resolveRelatedGames(
      topic.relatedGameCodes ?? [],
    );

    return {
      ...this.toListItem(topic, weekCtx, false),
      sections: topic.sections,
      safetyNotes: topic.safetyNotes,
      disclaimer: topic.disclaimer,
      coverImage: topic.coverImage,
      illustrationImage: topic.illustrationImage,
      relatedGames,
      relatedAiPrompt: topic.relatedAiPrompt,
    };
  }

  async getWeeklyPicks(
    query: WeeklyPicksQueryDto,
    userId?: string,
  ): Promise<CareTopicListItem[]> {
    const weekCtx = await this.resolveWeekContext(
      query.audience,
      query.babyId,
      userId,
      query.weekNumber,
      query.pregnancyWeek,
    );
    const items = this.content
      .listPublished(query.audience)
      .filter((topic) => this.matchesAudienceWeek(topic, weekCtx));
    return this.pickWeeklyTopics(items, query.audience, weekCtx, 3).map(
      (topic) => this.toListItem(topic, weekCtx, true),
    );
  }

  /** 首页「本周照护提示」单条 */
  async buildWeeklyTip(
    mode: 'born' | 'due',
    userId: string | undefined,
    babyId: string | undefined,
    weekNumber?: number,
    pregnancyWeek?: number,
  ): Promise<CareWeeklyTipView | null> {
    const audience: CareAudience = mode === 'due' ? 'maternal' : 'baby';
    const weekCtx = await this.resolveWeekContext(
      audience,
      babyId,
      userId,
      weekNumber,
      pregnancyWeek,
    );
    const items = this.content
      .listPublished(audience)
      .filter((topic) => this.matchesAudienceWeek(topic, weekCtx));
    const [top] = this.pickWeeklyTopics(items, audience, weekCtx, 1);
    if (!top) {
      return null;
    }
    return {
      code: top.code,
      title: top.title,
      summary: top.summary,
      audience,
    };
  }

  getAiContext(code: string): string {
    return this.content.buildAiContextBlock(code);
  }

  private pickWeeklyTopics(
    items: CareTopicRaw[],
    audience: CareAudience,
    weekCtx: WeekContext,
    limit: number,
  ): CareTopicRaw[] {
    const sorted = [...items].sort(
      (a, b) => (b.priority ?? 0) - (a.priority ?? 0),
    );
    if (audience === 'baby' && weekCtx.weekNumber !== undefined) {
      const seed = weekCtx.weekNumber;
      const rotated = [
        ...sorted.slice(seed % Math.max(sorted.length, 1)),
        ...sorted.slice(0, seed % Math.max(sorted.length, 1)),
      ];
      return rotated.slice(0, limit);
    }
    if (audience === 'maternal' && weekCtx.pregnancyWeek !== undefined) {
      const seed = weekCtx.pregnancyWeek;
      const rotated = [
        ...sorted.slice(seed % Math.max(sorted.length, 1)),
        ...sorted.slice(0, seed % Math.max(sorted.length, 1)),
      ];
      return rotated.slice(0, limit);
    }
    return sorted.slice(0, limit);
  }

  private async resolveWeekContext(
    audience: CareAudience,
    babyId: string | undefined,
    userId: string | undefined,
    weekNumber?: number,
    pregnancyWeek?: number,
  ): Promise<WeekContext> {
    if (babyId && userId) {
      const baby = await this.babyService.assertUserCanAccessBaby(
        babyId,
        userId,
      );
      if (audience === 'baby' && baby.birthDate) {
        const age = computeWeekAge(baby.birthDate);
        return { weekNumber: age.weekNumber };
      }
      if (audience === 'maternal' && baby.expectedDate && !baby.birthDate) {
        const status = computeDueDateStatus(baby.expectedDate);
        if (status.pregnancyWeek) {
          return { pregnancyWeek: status.pregnancyWeek };
        }
      }
    }

    if (audience === 'baby' && weekNumber !== undefined) {
      return { weekNumber };
    }
    if (audience === 'maternal' && pregnancyWeek !== undefined) {
      return { pregnancyWeek };
    }

    return {};
  }

  private matchesAudienceWeek(
    topic: CareTopicRaw,
    ctx: WeekContext,
  ): boolean {
    if (topic.audience === 'baby') {
      if (ctx.weekNumber === undefined) {
        return true;
      }
      return CareContentService.matchesBabyWeek(topic, ctx.weekNumber);
    }
    if (ctx.pregnancyWeek === undefined) {
      return true;
    }
    return CareContentService.matchesPregnancyWeek(
      topic,
      ctx.pregnancyWeek,
    );
  }

  private toListItem(
    topic: CareTopicRaw,
    ctx: WeekContext,
    isWeeklyPick: boolean,
  ): CareTopicListItem {
    let weekLabel: string | undefined;
    if (topic.audience === 'baby' && topic.minWeek !== undefined) {
      weekLabel = `${topic.minWeek}–${topic.maxWeek ?? 52} 周`;
    }
    if (
      topic.audience === 'maternal' &&
      topic.minPregnancyWeek !== undefined
    ) {
      weekLabel = `孕 ${topic.minPregnancyWeek}–${topic.maxPregnancyWeek ?? 40} 周`;
    }
    if (ctx.weekNumber !== undefined && topic.audience === 'baby') {
      weekLabel = `当前第 ${ctx.weekNumber} 周适用`;
    }
    if (ctx.pregnancyWeek !== undefined && topic.audience === 'maternal') {
      weekLabel = `当前孕 ${ctx.pregnancyWeek} 周适用`;
    }

    return {
      code: topic.code,
      audience: topic.audience,
      category: topic.category,
      categoryLabel: this.content.getCategoryLabel(
        topic.audience,
        topic.category,
      ),
      title: topic.title,
      summary: topic.summary,
      weekLabel,
      isWeeklyPick,
    };
  }

  private async resolveRelatedGames(
    codes: string[],
  ): Promise<CareRelatedGame[]> {
    if (!codes.length) {
      return [];
    }
    const games = await this.gameRepo.find({
      where: {
        code: In(codes),
        status: GameStatus.PUBLISHED,
      },
    });
    const byCode = new Map(
      games
        .filter((g) => g.code)
        .map((g) => [g.code as string, g]),
    );
    return codes
      .map((code) => {
        const game = byCode.get(code);
        if (!game) {
          return null;
        }
        return { code, id: game.id, title: game.title };
      })
      .filter((item): item is CareRelatedGame => item !== null);
  }
}

interface WeekContext {
  weekNumber?: number;
  pregnancyWeek?: number;
}
