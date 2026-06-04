/**
 * 早教模块业务服务。
 *
 * 覆盖：本周计划生成、游戏库、我的计划、加入计划、我们玩过啦。
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { Baby } from '../baby/entities/baby.entity';
import { BabyService } from '../baby/baby.service';
import { resolveBabyProfileMode } from '../baby/baby-profile.util';
import { BabyProfileMode } from '../baby/enums/baby-profile-mode.enum';
import { PrenatalContentService } from '../prenatal/prenatal-content.service';
import { RedisService } from '../redis/redis.service';
import { resolveWeekTheme } from './config/week-theme.config';
import { GameListQueryDto } from './dto/game-list-query.dto';
import { InteractPlanDto } from './dto/interact-plan.dto';
import { MyPlanQueryDto } from './dto/my-plan-query.dto';
import { WeeklyPlanQueryDto } from './dto/weekly-plan-query.dto';
import { GameLog } from './entities/game-log.entity';
import { Game } from './entities/game.entity';
import { Plan } from './entities/plan.entity';
import { GameModule } from './enums/game-module.enum';
import { GameStatus } from './enums/game-status.enum';
import { PlanStatus } from './enums/plan-status.enum';
import { PlanType } from './enums/plan-type.enum';
import { ALL_GAME_MODULES, getModuleLabel } from './utils/module-label.util';
import {
  canInteractPlan,
  canJoinPlan,
  canLeavePlan,
} from './utils/plan-status.util';
import {
  addDays,
  buildWeeklyPlanSlots,
  secondsUntilWeekEnd,
  startOfWeekMonday,
  toYmd,
} from './utils/weekly-plan-schedule.util';

export interface PlanItemView {
  id: string;
  gameId: string | null;
  title: string;
  description: string | null;
  purpose: string | null;
  module: GameModule | null;
  moduleLabel: string;
  status: PlanStatus;
  scheduledDate: string;
  durationMin: number | null;
  coverImage: string | null;
  completedAt: string | null;
  isJoined: boolean;
}

export interface WeeklyPlanView {
  mode: 'born' | 'due';
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
    weekNumber: number;
    dayInWeek: number;
    daysSinceBirth: number;
    ageLabel: string;
  };
  week: {
    weekNumber: number;
    themeTitle: string;
    themeDescription: string;
  };
  skillProgress: Array<{
    module: GameModule;
    label: string;
    done: number;
    total: number;
  }>;
  today: {
    weekdayLabel: string;
    date: string;
    featured: PlanItemView | null;
    others: PlanItemView[];
  };
  weekend: {
    dates: string[];
    hint: string;
    items: PlanItemView[];
  };
  plans: PlanItemView[];
  emptyState?: {
    title: string;
    content: string;
    actionText: string;
    actionType: 'browse_library' | 'home';
  };
  prenatalPlan?: {
    pregnancyWeek: number;
    theme: string;
    themeDescription: string;
    activities: Array<{
      code: string;
      type: string;
      title: string;
      durationMin: number;
      steps: string[];
      safetyNote: string;
      sourceName: string;
      aiPrompt: string;
      partnerFriendly: boolean;
      coverImage?: string;
    }>;
  };
}

export interface GameListItemView {
  id: string;
  title: string;
  description: string | null;
  module: GameModule;
  moduleLabel: string;
  durationMin: number | null;
  coverImage: string | null;
  minAgeMonth: number;
  maxAgeMonth: number;
  isBookmarked: boolean;
  /** 预产期模式下为 true：仅浏览，不可加入计划 */
  previewOnly?: boolean;
}

export interface GameListResult {
  mode: 'born' | 'due';
  list: GameListItemView[];
  total: number;
  page: number;
  previewNotice?: string;
}

export interface MyPlanView {
  mode: 'born' | 'due';
  date: string;
  items: PlanItemView[];
  emptyState?: {
    title: string;
    content: string;
    actionText: string;
  };
}

export interface GameDetailView extends GameListItemView {
  purpose: string | null;
  materials: string | null;
  steps: Array<Record<string, unknown>> | null;
  tips: string | null;
  safetyTips: string[] | null;
  source: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  videoUrl: string | null;
  galleryImages: string[] | null;
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

@Injectable()
export class EducationService {
  constructor(
    private readonly babyService: BabyService,
    private readonly prenatalContent: PrenatalContentService,
    private readonly redis: RedisService,
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
    @InjectRepository(Plan)
    private readonly planRepo: Repository<Plan>,
    @InjectRepository(GameLog)
    private readonly gameLogRepo: Repository<GameLog>,
  ) {}

  async getWeeklyPlan(
    userId: string,
    query: WeeklyPlanQueryDto,
  ): Promise<WeeklyPlanView> {
    const baby = await this.resolveBaby(userId, query.babyId);
    const profileMode = resolveBabyProfileMode(baby);
    if (profileMode === BabyProfileMode.DUE) {
      const status = computeDueDateStatus(baby.expectedDate!);
      const pregnancyWeek = EducationService.resolveDuePregnancyWeek(
        query.pregnancyWeek,
        status.pregnancyWeek,
      );
      const cacheKey = EducationService.dueWeeklyPlanCacheKey(
        baby.id,
        pregnancyWeek,
      );
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        try {
          return JSON.parse(cached) as WeeklyPlanView;
        } catch {
          await this.redis.del(cacheKey);
        }
      }
      const view = this.buildDueWeeklyPlanView(baby, pregnancyWeek);
      await this.redis.setex(cacheKey, 300, JSON.stringify(view));
      return view;
    }

    const weekAge = computeWeekAge(baby.birthDate!);
    const cacheKey = EducationService.weeklyPlanCacheKey(
      baby.id,
      weekAge.weekNumber,
    );
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as WeeklyPlanView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    await this.ensureWeeklyPlans(baby, userId, weekAge.weekNumber);
    const view = await this.buildWeeklyPlanView(baby, weekAge);
    await this.redis.setex(
      cacheKey,
      secondsUntilWeekEnd(),
      JSON.stringify(view),
    );
    return view;
  }

  async listGames(
    query: GameListQueryDto,
    userId?: string,
  ): Promise<GameListResult> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    let mode: 'born' | 'due' = 'born';
    let previewNotice: string | undefined;

    if (query.babyId && userId) {
      const baby = await this.babyService.assertUserCanAccessBaby(
        query.babyId,
        userId,
      );
      if (!baby.birthDate && baby.expectedDate) {
        mode = 'due';
        previewNotice =
          '以下为出生后亲子游戏预习，仅可浏览；加入计划与打卡需在宝宝出生后开启。';
      }
    }

    const minMonth =
      query.minAgeMonth ?? (mode === 'due' ? 0 : 0);
    const maxMonth =
      query.maxAgeMonth ?? (mode === 'due' ? 3 : 36);

    const qb = this.gameRepo
      .createQueryBuilder('game')
      .where('game.status = :status', { status: GameStatus.PUBLISHED });
    EducationService.applyApprovedContentFilter(qb);
    EducationService.applyPhase1GameFilter(qb);
    qb.andWhere('game.min_age_month <= :maxMonth', { maxMonth })
      .andWhere('game.max_age_month >= :minMonth', { minMonth });

    if (query.module) {
      qb.andWhere('game.module = :module', { module: query.module });
    }
    if (query.keyword?.trim()) {
      qb.andWhere('game.title ILIKE :keyword', {
        keyword: `%${query.keyword.trim()}%`,
      });
    }

    const [games, total] = await qb
      .orderBy('game.sort_order', 'ASC')
      .addOrderBy('game.created_at', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      mode,
      list: games.map((game) =>
        this.toGameListItem(game, false, mode === 'due'),
      ),
      total,
      page,
      previewNotice,
    };
  }

  async getGameDetail(gameId: string): Promise<GameDetailView> {
    const game = await this.gameRepo.findOne({ where: { id: gameId } });
    if (!game || game.status !== GameStatus.PUBLISHED) {
      throw new BusinessException(404, '游戏不存在或已下架');
    }
    if (
      game.reviewStatus &&
      game.reviewStatus !== ContentReviewStatus.APPROVED
    ) {
      throw new BusinessException(404, '游戏不存在或已下架');
    }
    return this.toGameDetail(game, false);
  }

  async getMyPlan(
    userId: string,
    query: MyPlanQueryDto,
  ): Promise<MyPlanView> {
    const baby = await this.resolveBaby(userId, query.babyId);
    const date = query.date ?? toYmd(new Date());

    if (!baby.birthDate && baby.expectedDate) {
      return {
        mode: 'due',
        date,
        items: [],
        emptyState: {
          title: '出生后再制定游戏计划',
          content:
            '预产期模式下仅提供胎教阅读与出生后游戏预习；填写宝宝生日后，可生成本周计划并加入「我的计划」。',
          actionText: '去看本周胎教',
        },
      };
    }

    const plans = await this.planRepo.find({
      where: { babyId: baby.id, scheduledDate: date },
      relations: ['game'],
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    return {
      mode: 'born',
      date,
      items: plans
        .filter(
          (plan) =>
            plan.status === PlanStatus.JOINED ||
            plan.status === PlanStatus.INTERACTED,
        )
        .map((plan) => this.toPlanItem(plan)),
    };
  }

  async joinPlan(userId: string, planId: string): Promise<PlanItemView> {
    const plan = await this.loadPlanForUser(planId, userId);
    await this.assertBornBabyForEducationWrites(plan.babyId, userId);
    if (!canJoinPlan(plan.status)) {
      throw new BusinessException(400, '该计划已加入或不可重复加入');
    }

    plan.status = PlanStatus.JOINED;
    const saved = await this.planRepo.save(plan);
    await this.invalidateWeeklyCache(plan.babyId, plan.weekNumber ?? 0);
    await this.invalidateHomeDashboard(plan.babyId);
    return this.toPlanItem(saved);
  }

  async leavePlan(userId: string, planId: string): Promise<PlanItemView> {
    const plan = await this.loadPlanForUser(planId, userId);
    await this.assertBornBabyForEducationWrites(plan.babyId, userId);
    if (!canLeavePlan(plan.status)) {
      throw new BusinessException(400, '该计划未加入或不可取消');
    }

    plan.status = PlanStatus.PLANNED;
    const saved = await this.planRepo.save(plan);
    await this.invalidateWeeklyCache(plan.babyId, plan.weekNumber ?? 0);
    await this.invalidateHomeDashboard(plan.babyId);
    return this.toPlanItem(saved);
  }

  async interactPlan(
    userId: string,
    planId: string,
    dto: InteractPlanDto,
  ): Promise<PlanItemView> {
    const plan = await this.loadPlanForUser(planId, userId);
    await this.assertBornBabyForEducationWrites(plan.babyId, userId);
    if (!canInteractPlan(plan.status)) {
      throw new BusinessException(400, '该计划已完成或不可记录');
    }
    if (!plan.gameId) {
      throw new BusinessException(400, '计划未关联游戏内容');
    }

    const now = new Date();
    await this.gameLogRepo.save(
      this.gameLogRepo.create({
        babyId: plan.babyId,
        userId,
        planId: plan.id,
        gameId: plan.gameId,
        interactedAt: now,
        emotion: dto.emotion?.trim() || null,
        note: dto.note?.trim() || null,
      }),
    );

    plan.status = PlanStatus.INTERACTED;
    plan.isCompleted = true;
    plan.completedAt = now;
    plan.emotion = dto.emotion?.trim() || null;
    plan.note = dto.note?.trim() || null;

    const saved = await this.planRepo.save(plan);
    await this.invalidateWeeklyCache(plan.babyId, plan.weekNumber ?? 0);
    await this.invalidateHomeDashboard(plan.babyId);
    return this.toPlanItem(saved);
  }

  private async ensureWeeklyPlans(
    baby: Baby,
    userId: string,
    weekNumber: number,
  ): Promise<void> {
    const weekStart = startOfWeekMonday();
    const slots = buildWeeklyPlanSlots(weekStart);
    const plans: Plan[] = [];
    for (const slot of slots) {
      const game = await this.pickGameForModule(slot.module, weekNumber);
      if (!game) {
        continue;
      }
      const exists = await this.planRepo.exist({
        where: {
          babyId: baby.id,
          weekNumber,
          scheduledDate: slot.ymd,
          gameId: game.id,
        },
      });
      if (exists) {
        continue;
      }
      plans.push(
        this.planRepo.create({
          babyId: baby.id,
          creatorId: userId,
          gameId: game.id,
          module: slot.module,
          planType: PlanType.WEEKLY,
          status: PlanStatus.PLANNED,
          title: game.title,
          description: game.description ?? game.purpose ?? null,
          scheduledDate: slot.ymd,
          weekNumber,
          sortOrder: ALL_GAME_MODULES.indexOf(slot.module),
        }),
      );
    }

    if (plans.length > 0) {
      await this.planRepo.save(plans);
    }
  }

  private pickGameForModule(
    module: GameModule,
    weekNumber: number,
  ): Promise<Game | null> {
    return this.gameRepo
      .createQueryBuilder('game')
      .where('game.status = :status', { status: GameStatus.PUBLISHED })
      .andWhere('game.module = :module', { module })
      .andWhere('(game.min_age_week IS NULL OR game.min_age_week <= :week)', {
        week: weekNumber,
      })
      .andWhere('(game.max_age_week IS NULL OR game.max_age_week >= :week)', {
        week: weekNumber,
      })
      .andWhere(
        '(game.review_status IS NULL OR game.review_status = :approved)',
        { approved: ContentReviewStatus.APPROVED },
      )
      .andWhere('game.code IS NOT NULL')
      .orderBy('game.sort_order', 'ASC')
      .addOrderBy('game.created_at', 'ASC')
      .getMany()
      .then((games) => {
        if (games.length === 0) {
          return null;
        }
        return games[weekNumber % games.length] ?? games[0];
      });
  }

  private async buildWeeklyPlanView(
    baby: Baby,
    weekAge: ReturnType<typeof computeWeekAge>,
  ): Promise<WeeklyPlanView> {
    const weekTheme = resolveWeekTheme(weekAge.weekNumber);
    const plans = await this.planRepo.find({
      where: {
        babyId: baby.id,
        weekNumber: weekAge.weekNumber,
        planType: PlanType.WEEKLY,
      },
      relations: ['game'],
      order: { scheduledDate: 'ASC', sortOrder: 'ASC' },
    });
    const items = plans.map((plan) => this.toPlanItem(plan));
    const today = new Date();
    const todayYmd = toYmd(today);
    const todayItems = items.filter((item) => item.scheduledDate === todayYmd);
    const weekStart = startOfWeekMonday(today);
    const weekendDates = [
      toYmd(addDays(weekStart, 5)),
      toYmd(addDays(weekStart, 6)),
    ];
    const weekendItems = items.filter((item) =>
      weekendDates.includes(item.scheduledDate),
    );

    return {
      mode: 'born',
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        weekNumber: weekAge.weekNumber,
        dayInWeek: weekAge.dayInWeek,
        daysSinceBirth: weekAge.daysSinceBirth,
        ageLabel: EducationService.buildAgeLabel(weekAge.daysSinceBirth),
      },
      week: {
        weekNumber: weekAge.weekNumber,
        themeTitle: weekTheme.themeTitle,
        themeDescription: weekTheme.themeDescription,
      },
      skillProgress: ALL_GAME_MODULES.map((module) => {
        const modulePlans = plans.filter((plan) => plan.module === module);
        return {
          module,
          label: getModuleLabel(module),
          done: modulePlans.filter(
            (plan) => plan.status === PlanStatus.INTERACTED,
          ).length,
          total: Math.max(1, modulePlans.length),
        };
      }),
      today: {
        weekdayLabel: WEEKDAY_LABELS[today.getDay()],
        date: todayYmd,
        featured: todayItems[0] ?? null,
        others: todayItems.slice(1),
      },
      weekend: {
        dates: weekendDates,
        hint: '还没玩？随时可以开始，或换个时间～',
        items: weekendItems,
      },
      plans: items,
    };
  }

  private static resolveDuePregnancyWeek(
    requested: number | undefined,
    computed: number | null | undefined,
  ): number {
    if (
      typeof requested === 'number' &&
      Number.isInteger(requested) &&
      requested >= 1 &&
      requested <= 40
    ) {
      return requested;
    }
    return computed ?? 20;
  }

  private buildDueWeeklyPlanView(
    baby: Baby,
    pregnancyWeekOverride?: number,
  ): WeeklyPlanView {
    const status = computeDueDateStatus(baby.expectedDate!);
    const pregnancyWeek = EducationService.resolveDuePregnancyWeek(
      pregnancyWeekOverride,
      status.pregnancyWeek,
    );
    const prenatalPlan = this.prenatalContent.getPrenatalEduPlan(pregnancyWeek);
    const today = new Date();
    const todayYmd = toYmd(today);

    return {
      mode: 'due',
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        weekNumber: pregnancyWeek,
        dayInWeek: status.pregnancyDayInWeek ?? 0,
        daysSinceBirth: 0,
        ageLabel: buildDueAgeLabel(status),
      },
      week: {
        weekNumber: pregnancyWeek,
        themeTitle: prenatalPlan.theme,
        themeDescription: prenatalPlan.themeDescription,
      },
      skillProgress: ALL_GAME_MODULES.map((module) => ({
        module,
        label: getModuleLabel(module),
        done: 0,
        total: 1,
      })),
      today: {
        weekdayLabel: WEEKDAY_LABELS[today.getDay()],
        date: todayYmd,
        featured: null,
        others: [],
      },
      weekend: {
        dates: [],
        hint: '',
        items: [],
      },
      plans: [],
      prenatalPlan,
    };
  }

  private async resolveBaby(userId: string, babyId?: string): Promise<Baby> {
    return babyId
      ? this.babyService.assertUserCanAccessBaby(babyId, userId)
      : this.babyService.getDefaultBabyForUser(userId);
  }

  /** 预产期宝宝禁止加入计划、玩过啦等写入 */
  private async assertBornBabyForEducationWrites(
    babyId: string,
    userId: string,
  ): Promise<void> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (!baby.birthDate && baby.expectedDate) {
      throw new BusinessException(
        400,
        '预产期模式下仅可浏览胎教与游戏预习，请在宝宝出生后加入计划',
      );
    }
  }

  private async loadPlanForUser(planId: string, userId: string): Promise<Plan> {
    const plan = await this.planRepo.findOne({
      where: { id: planId },
      relations: ['game'],
    });
    if (!plan) {
      throw new BusinessException(404, '计划不存在');
    }
    await this.babyService.assertUserCanAccessBaby(plan.babyId, userId);
    return plan;
  }

  private toPlanItem(plan: Plan): PlanItemView {
    const module = plan.module ?? plan.game?.module ?? null;
    return {
      id: plan.id,
      gameId: plan.gameId ?? null,
      title: plan.title,
      description: plan.description ?? plan.game?.description ?? null,
      purpose: plan.game?.purpose ?? null,
      module,
      moduleLabel: module ? getModuleLabel(module) : '亲子游戏',
      status: plan.status,
      scheduledDate: plan.scheduledDate,
      durationMin: plan.game?.durationMin ?? null,
      coverImage: plan.game?.coverImage ?? null,
      completedAt: plan.completedAt?.toISOString() ?? null,
      isJoined:
        plan.status === PlanStatus.JOINED ||
        plan.status === PlanStatus.INTERACTED,
    };
  }

  private toGameListItem(
    game: Game,
    isBookmarked: boolean,
    previewOnly = false,
  ): GameListItemView {
    return {
      id: game.id,
      title: game.title,
      description: game.description ?? null,
      module: game.module,
      moduleLabel: getModuleLabel(game.module),
      durationMin: game.durationMin ?? null,
      coverImage: game.coverImage ?? null,
      minAgeMonth: game.minAgeMonth,
      maxAgeMonth: game.maxAgeMonth,
      isBookmarked: previewOnly ? false : isBookmarked,
      previewOnly: previewOnly || undefined,
    };
  }

  private toGameDetail(game: Game, isBookmarked: boolean): GameDetailView {
    return {
      ...this.toGameListItem(game, isBookmarked),
      purpose: game.purpose ?? null,
      materials: game.materials ?? null,
      steps: game.steps ?? null,
      tips: game.tips ?? null,
      safetyTips: game.safetyTips ?? null,
      source: game.source ?? game.sourceName ?? null,
      sourceName: game.sourceName ?? null,
      sourceUrl: game.sourceUrl ?? null,
      videoUrl: game.videoUrl ?? null,
      galleryImages: game.galleryImages ?? null,
    };
  }

  private static applyApprovedContentFilter(
    qb: ReturnType<Repository<Game>['createQueryBuilder']>,
  ): void {
    qb.andWhere(
      '(game.review_status IS NULL OR game.review_status = :approved)',
      { approved: ContentReviewStatus.APPROVED },
    );
  }

  /** Phase 1 内容包游戏均有 code；过滤掉早期无 code 的种子数据，避免列表前排无封面 */
  private static applyPhase1GameFilter(
    qb: ReturnType<Repository<Game>['createQueryBuilder']>,
  ): void {
    qb.andWhere('game.code IS NOT NULL');
  }

  private async invalidateWeeklyCache(
    babyId: string,
    weekNumber: number,
  ): Promise<void> {
    await this.redis.del(EducationService.weeklyPlanCacheKey(babyId, weekNumber));
  }

  private async invalidateHomeDashboard(babyId: string): Promise<void> {
    const keys = await this.redis.raw().keys(`baby:${babyId}:home_dashboard:*`);
    if (keys.length > 0) {
      await this.redis.raw().del(...keys);
    }
  }

  private static weeklyPlanCacheKey(babyId: string, weekNumber: number): string {
    return `baby:${babyId}:weekly_plan:v2:${weekNumber}`;
  }

  private static dueWeeklyPlanCacheKey(
    babyId: string,
    pregnancyWeek: number,
  ): string {
    return `baby:${babyId}:weekly_plan:due:w${pregnancyWeek}`;
  }

  private static buildAgeLabel(daysSinceBirth: number): string {
    const months = Math.max(0, Math.floor(daysSinceBirth / 30));
    const weekInMonth = Math.floor((Math.max(0, daysSinceBirth) % 30) / 7) + 1;
    return `${months}个月第${weekInMonth}周`;
  }
}
