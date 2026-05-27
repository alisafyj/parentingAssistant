/**
 * 成长里程碑服务。
 *
 * 负责技能树查询、节点点亮，以及首页里程碑卡片状态复用。
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyService } from '../baby/baby.service';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import { GameModule } from '../education/enums/game-module.enum';
import { MilestoneEventStatus } from '../education/enums/milestone-event-status.enum';
import { RedisService } from '../redis/redis.service';
import { pickStaticMilestone } from '../home/home.static-content';
import { AchieveMilestoneDto } from './dto/achieve-milestone.dto';
import { MilestoneTreeQueryDto } from './dto/milestone-tree-query.dto';
import { buildAgeLabel, startOfLocalDay, toYmd } from './utils/growth-date.util';

export type MilestoneNodeStatus = 'achieved' | 'recommended' | 'locked' | 'open';

export interface MilestoneNodeView {
  id: string;
  milestoneCode: string;
  title: string;
  description: string;
  abilityType: GameModule;
  suggestedStartWeek: number;
  suggestedEndWeek: number;
  ageMonthLabel: string;
  icon: string;
  importance: number;
  sortOrder: number;
  sourceNote: string | null;
  status: MilestoneNodeStatus;
  locked: boolean;
  achievedDate: string | null;
  note: string | null;
}

export interface MilestoneAbilityView {
  type: GameModule;
  label: string;
  themeColor: string;
  achievedCount: number;
  totalCount: number;
  nodes: MilestoneNodeView[];
}

export interface MilestoneTreeView {
  mode: 'normal' | 'prenatal';
  baby: {
    id: string;
    name: string;
    weekNumber: number;
    ageLabel: string;
  };
  summary: {
    achievedCount: number;
    totalCount: number;
    currentWeekRecommendedCount: number;
  };
  abilities: MilestoneAbilityView[];
}

export interface HomeMilestoneCardView {
  id: string;
  title: string;
  content: string;
  achieved: boolean;
  encouragement: string;
  achievedDate?: string;
}

const ABILITY_META: Record<GameModule, { label: string; themeColor: string }> = {
  [GameModule.GROSS_MOTOR]: { label: '大运动', themeColor: '#f47a64' },
  [GameModule.FINE_MOTOR]: { label: '精细运动', themeColor: '#5aa9e6' },
  [GameModule.COGNITIVE]: { label: '感官认知', themeColor: '#f2bd3a' },
  [GameModule.LANGUAGE]: { label: '语言启蒙', themeColor: '#7fbd6a' },
  [GameModule.SOCIAL_EMOTIONAL]: { label: '社交情感', themeColor: '#9b7be8' },
};

const ABILITY_ORDER = [
  GameModule.GROSS_MOTOR,
  GameModule.FINE_MOTOR,
  GameModule.COGNITIVE,
  GameModule.LANGUAGE,
  GameModule.SOCIAL_EMOTIONAL,
];

@Injectable()
export class MilestoneService {
  private static readonly TREE_CACHE_TTL_SECONDS = 600;
  private static readonly STATIC_MILESTONE_CODE_PREFIX = 'static_week_';

  constructor(
    private readonly babyService: BabyService,
    private readonly redis: RedisService,
    @InjectRepository(MilestoneEvent)
    private readonly milestoneRepo: Repository<MilestoneEvent>,
    @InjectRepository(BabyMilestone)
    private readonly babyMilestoneRepo: Repository<BabyMilestone>,
  ) {}

  async getTree(
    userId: string,
    babyId: string,
    query: MilestoneTreeQueryDto,
  ): Promise<MilestoneTreeView> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (!baby.birthDate) {
      return {
        mode: 'prenatal',
        baby: {
          id: baby.id,
          name: baby.name,
          weekNumber: 0,
          ageLabel: '预产期模式',
        },
        summary: {
          achievedCount: 0,
          totalCount: 0,
          currentWeekRecommendedCount: 0,
        },
        abilities: [],
      };
    }

    const weekAge = computeWeekAge(baby.birthDate);
    const includeFuture = query.includeFuture !== 'false';
    const cacheKey = MilestoneService.treeCacheKey(
      baby.id,
      weekAge.weekNumber,
      query.abilityType ?? 'all',
      includeFuture,
    );
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as MilestoneTreeView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const qb = this.milestoneRepo
      .createQueryBuilder('milestone')
      .where('milestone.status = :status', {
        status: MilestoneEventStatus.PUBLISHED,
      })
      .orderBy('milestone.ability_type', 'ASC')
      .addOrderBy('milestone.sort_order', 'ASC')
      .addOrderBy('milestone.suggested_start_week', 'ASC');

    if (query.abilityType) {
      qb.andWhere('milestone.ability_type = :abilityType', {
        abilityType: query.abilityType,
      });
    }
    if (!includeFuture) {
      qb.andWhere('milestone.suggested_start_week <= :maxWeek', {
        maxWeek: weekAge.weekNumber + 4,
      });
    }

    const [definitions, achievedRecords] = await Promise.all([
      qb.getMany(),
      this.babyMilestoneRepo.find({ where: { babyId: baby.id } }),
    ]);
    const achievedMap = new Map(
      achievedRecords.map((record) => [record.milestoneEventId, record]),
    );

    const abilities = ABILITY_ORDER.filter(
      (type) => !query.abilityType || query.abilityType === type,
    ).map((type) => {
      const nodes = definitions
        .filter((definition) => definition.abilityType === type)
        .map((definition) =>
          MilestoneService.toNodeView(
            definition,
            achievedMap.get(definition.id) ?? null,
            weekAge.weekNumber,
          ),
        );
      return {
        type,
        label: ABILITY_META[type].label,
        themeColor: ABILITY_META[type].themeColor,
        achievedCount: nodes.filter((node) => node.status === 'achieved').length,
        totalCount: nodes.length,
        nodes,
      };
    });

    const flatNodes = abilities.flatMap((ability) => ability.nodes);
    const result: MilestoneTreeView = {
      mode: 'normal',
      baby: {
        id: baby.id,
        name: baby.name,
        weekNumber: weekAge.weekNumber,
        ageLabel: buildAgeLabel(baby.birthDate, weekAge.daysSinceBirth),
      },
      summary: {
        achievedCount: flatNodes.filter((node) => node.status === 'achieved')
          .length,
        totalCount: flatNodes.length,
        currentWeekRecommendedCount: flatNodes.filter(
          (node) => node.status === 'recommended',
        ).length,
      },
      abilities,
    };

    await this.redis.setex(
      cacheKey,
      MilestoneService.TREE_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );
    return result;
  }

  async achieveMilestone(
    userId: string,
    babyId: string,
    milestoneId: string,
    dto: AchieveMilestoneDto,
  ): Promise<{ achieved: true; achievedDate: string }> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (!baby.birthDate) {
      throw new BusinessException(400, '预产期模式暂不支持里程碑打卡');
    }

    const milestone = milestoneId.startsWith('static-week-')
      ? await this.ensureStaticMilestoneEvent(milestoneId)
      : await this.milestoneRepo.findOne({ where: { id: milestoneId } });

    if (!milestone || milestone.status !== MilestoneEventStatus.PUBLISHED) {
      throw new BusinessException(404, '里程碑不存在');
    }

    const achievedDate =
      dto.achievedDate ?? toYmd(startOfLocalDay(new Date()));
    const existed = await this.babyMilestoneRepo.findOne({
      where: { babyId, milestoneEventId: milestone.id },
    });

    if (!existed) {
      const weekAge = computeWeekAge(baby.birthDate, new Date(achievedDate));
      await this.babyMilestoneRepo.save(
        this.babyMilestoneRepo.create({
          babyId,
          milestoneEventId: milestone.id,
          recordedBy: userId,
          weekNumber: weekAge.weekNumber,
          achievedDate,
          note: dto.note ?? null,
        }),
      );
    }

    await this.invalidateMilestoneAndHomeCache(babyId);
    return { achieved: true, achievedDate: existed?.achievedDate ?? achievedDate };
  }

  async buildHomeMilestoneCard(
    babyId: string,
    weekNumber: number,
  ): Promise<HomeMilestoneCardView> {
    const milestone = await this.milestoneRepo
      .createQueryBuilder('milestone')
      .where('milestone.status = :status', {
        status: MilestoneEventStatus.PUBLISHED,
      })
      .andWhere('milestone.suggested_start_week <= :weekNumber', {
        weekNumber,
      })
      .andWhere('milestone.suggested_end_week >= :weekNumber', {
        weekNumber,
      })
      .orderBy('milestone.importance', 'DESC')
      .addOrderBy('milestone.sort_order', 'ASC')
      .getOne();
    const fallback = pickStaticMilestone(weekNumber);

    if (!milestone) {
      const milestoneCode = `${MilestoneService.STATIC_MILESTONE_CODE_PREFIX}${weekNumber}`;
      const staticEvent = await this.milestoneRepo.findOne({
        where: { milestoneCode },
      });
      const achievedRecord = staticEvent
        ? await this.babyMilestoneRepo.findOne({
            where: { babyId, milestoneEventId: staticEvent.id },
          })
        : null;

      return {
        id: `static-week-${weekNumber}`,
        title: fallback.title,
        content: fallback.content,
        achieved: Boolean(achievedRecord),
        encouragement: fallback.encouragement,
        achievedDate: achievedRecord?.achievedDate,
      };
    }

    const achievedRecord = await this.babyMilestoneRepo.findOne({
      where: { babyId, milestoneEventId: milestone.id },
    });

    return {
      id: milestone.id,
      title: fallback.title,
      content: milestone.description,
      achieved: Boolean(achievedRecord),
      encouragement: fallback.encouragement,
      achievedDate: achievedRecord?.achievedDate,
    };
  }

  async invalidateMilestoneAndHomeCache(babyId: string): Promise<void> {
    const keys = await this.redis
      .raw()
      .keys(`baby:${babyId}:milestone_tree:*`);
    const homeKeys = await this.redis
      .raw()
      .keys(`baby:${babyId}:home_dashboard:*`);
    const allKeys = [...keys, ...homeKeys];
    if (allKeys.length > 0) {
      await this.redis.raw().del(...allKeys);
    }
  }

  private async ensureStaticMilestoneEvent(
    milestoneId: string,
  ): Promise<MilestoneEvent> {
    const weekNumber = Number(milestoneId.replace('static-week-', ''));
    if (!Number.isFinite(weekNumber) || weekNumber < 0) {
      throw new BusinessException(400, '里程碑 ID 无效');
    }

    const milestoneCode = `${MilestoneService.STATIC_MILESTONE_CODE_PREFIX}${weekNumber}`;
    const existed = await this.milestoneRepo.findOne({
      where: { milestoneCode },
    });
    if (existed) {
      return existed;
    }

    const content = pickStaticMilestone(weekNumber);
    return this.milestoneRepo.save(
      this.milestoneRepo.create({
        milestoneCode,
        title: '本周小本领',
        description: content.content,
        abilityType: GameModule.SOCIAL_EMOTIONAL,
        suggestedStartWeek: weekNumber,
        suggestedEndWeek: weekNumber + 4,
        ageMonthLabel: `${Math.floor(weekNumber / 4)}月`,
        icon: '✨',
        importance: 4,
        sortOrder: 9999,
        sourceNote: '首页静态里程碑兜底内容。',
        status: MilestoneEventStatus.PUBLISHED,
      }),
    );
  }

  private static toNodeView(
    definition: MilestoneEvent,
    achieved: BabyMilestone | null,
    currentWeek: number,
  ): MilestoneNodeView {
    const locked = definition.suggestedStartWeek > currentWeek + 4;
    const recommended =
      !achieved &&
      !locked &&
      definition.suggestedStartWeek <= currentWeek &&
      definition.suggestedEndWeek >= currentWeek;
    return {
      id: definition.id,
      milestoneCode: definition.milestoneCode,
      title: definition.title,
      description: definition.description,
      abilityType: definition.abilityType,
      suggestedStartWeek: definition.suggestedStartWeek,
      suggestedEndWeek: definition.suggestedEndWeek,
      ageMonthLabel: definition.ageMonthLabel,
      icon: definition.icon,
      importance: definition.importance,
      sortOrder: definition.sortOrder,
      sourceNote: definition.sourceNote ?? null,
      status: achieved ? 'achieved' : locked ? 'locked' : recommended ? 'recommended' : 'open',
      locked,
      achievedDate: achieved?.achievedDate ?? null,
      note: achieved?.note ?? null,
    };
  }

  private static treeCacheKey(
    babyId: string,
    weekNumber: number,
    abilityType: GameModule | 'all',
    includeFuture: boolean,
  ): string {
    return `baby:${babyId}:milestone_tree:${weekNumber}:${abilityType}:${includeFuture}`;
  }
}
