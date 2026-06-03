import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { computeDueDateStatus } from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { monthAgeInt } from '../growth/utils/growth-date.util';
import { Baby } from '../baby/entities/baby.entity';
import { BabyService } from '../baby/baby.service';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { MilestoneService } from '../growth/milestone.service';
import { RedisService } from '../redis/redis.service';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { Game } from '../education/entities/game.entity';
import { Plan } from '../education/entities/plan.entity';
import { GameStatus } from '../education/enums/game-status.enum';
import { PlanStatus } from '../education/enums/plan-status.enum';
import { PlanType } from '../education/enums/plan-type.enum';
import { CareService } from '../care/care.service';
import type { CareWeeklyTipView } from '../care/care.types';
import { HealthScheduleService } from '../health-schedule/health-schedule.service';
import { PrenatalService } from '../prenatal/prenatal.service';
import { AchieveMilestoneDto } from './dto/achieve-milestone.dto';
import { HomeDashboardQueryDto } from './dto/home-dashboard-query.dto';
import {
  assembleDueHomeDashboard,
  type HomeDueDashboardView,
} from './home-due-dashboard.builder';
import {
  allDueQuotes,
  allQuotes,
  pickQuote,
  pickStaticFaq,
  pickStaticGame,
} from './home.static-content';

export interface WeekNavItem {
  weekNumber: number;
  dateRange: string;
  selected: boolean;
  completed: boolean;
  locked: boolean;
  dots: Array<'past' | 'today' | 'future'>;
}

export interface BornHomeDashboardView {
  mode: 'born';
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
    weekNumber: number;
    dayInWeek: number;
    daysSinceBirth: number;
    ageLabel: string;
  };
  weekNav: WeekNavItem[];
  milestoneCard: {
    id: string;
    title: string;
    content: string;
    achieved: boolean;
    encouragement: string;
    achievedDate?: string;
  };
  faqCard: {
    title: string;
    content: string;
    actions: Array<{
      text: string;
      type: string;
      targetKind?:
        | 'education_game'
        | 'care_topic'
        | 'growth_feeding'
        | 'growth_sleep';
      gameId?: string;
      careTopicCode?: string;
      sectionAnchor?: string;
    }>;
  };
  careWeeklyTip?: CareWeeklyTipView | null;
  gameCard: {
    /** 早教游戏 game.id（非 plan.id） */
    id?: string;
    title: string;
    description: string;
  };
  todayActions: Array<{
    id: string;
    type: 'vaccine' | 'checkup' | 'game' | 'sleep' | 'feeding';
    icon: string;
    text: string;
    actionText: string;
    gameId?: string;
  }>;
  quote: {
    text: string;
    remainingRefreshCount: number;
  };
}

/** @deprecated 使用 BornHomeDashboardView */
export type HomeDashboardView = BornHomeDashboardView;

export type HomeDashboardResponse = BornHomeDashboardView | HomeDueDashboardView;

@Injectable()
export class HomeService {
  private static readonly DASHBOARD_CACHE_TTL_SECONDS = 120;

  constructor(
    private readonly babyService: BabyService,
    private readonly healthScheduleService: HealthScheduleService,
    private readonly careService: CareService,
    private readonly prenatalService: PrenatalService,
    private readonly redis: RedisService,
    private readonly milestoneService: MilestoneService,
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
    @InjectRepository(Plan)
    private readonly planRepo: Repository<Plan>,
    @InjectRepository(FeedingRecord)
    private readonly feedingRepo: Repository<FeedingRecord>,
    @InjectRepository(SleepRecord)
    private readonly sleepRepo: Repository<SleepRecord>,
  ) {}

  async getDashboard(
    userId: string,
    query: HomeDashboardQueryDto,
  ): Promise<HomeDashboardResponse> {
    const baby = query.babyId
      ? await this.babyService.assertUserCanAccessBaby(query.babyId, userId)
      : await this.babyService.getDefaultBabyForUser(userId);

    if (!baby.birthDate) {
      return this.buildDueDashboard(userId, baby, query);
    }

    const current = computeWeekAge(baby.birthDate);
    const selectedWeek = query.weekNumber ?? current.weekNumber;
    const todayYmd = HomeService.toYmd(HomeService.startOfLocalDay(new Date()));
    const cacheKey = HomeService.dashboardCacheKey(
      baby.id,
      selectedWeek,
      todayYmd,
    );
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as BornHomeDashboardView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const [milestoneCard, gameCard, todayActions, faqCard, careWeeklyTip] =
      await Promise.all([
        this.buildMilestoneCard(baby.id, selectedWeek),
        this.buildGameCard(
          baby.id,
          baby.birthDate!,
          selectedWeek,
          current.weekNumber,
          current.daysSinceBirth,
        ),
        this.buildTodayActions(baby.id, selectedWeek),
        this.buildFaqCard(selectedWeek),
        this.careService.buildWeeklyTip(
          'born',
          userId,
          baby.id,
          current.weekNumber,
        ),
      ]);

    const result: BornHomeDashboardView = {
      mode: 'born',
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        weekNumber: current.weekNumber,
        dayInWeek: current.dayInWeek,
        daysSinceBirth: current.daysSinceBirth,
        ageLabel: HomeService.buildAgeLabel(
          baby.birthDate,
          current.daysSinceBirth,
        ),
      },
      weekNav: HomeService.buildWeekNav(
        baby.birthDate,
        current.weekNumber,
        current.dayInWeek,
        selectedWeek,
      ),
      milestoneCard,
      faqCard,
      careWeeklyTip,
      gameCard,
      todayActions,
      quote: {
        text: pickQuote(selectedWeek + current.daysSinceBirth),
        remainingRefreshCount: 3,
      },
    };

    await this.redis.setex(
      cacheKey,
      HomeService.DASHBOARD_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );

    return result;
  }

  private async buildDueDashboard(
    userId: string,
    baby: Baby,
    query: HomeDashboardQueryDto,
  ): Promise<HomeDueDashboardView> {
    if (!baby.expectedDate) {
      throw new BusinessException(400, '预产期模式缺少预产期');
    }

    const status = computeDueDateStatus(baby.expectedDate);
    const selectedWeek = Math.min(
      40,
      Math.max(
        1,
        query.pregnancyWeek ?? status.pregnancyWeek ?? 20,
      ),
    );
    const todayYmd = HomeService.toYmd(HomeService.startOfLocalDay(new Date()));
    const cacheKey = `baby:${baby.id}:home_due_dashboard:v1:${selectedWeek}:${todayYmd}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as HomeDueDashboardView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const [prenatalBundle, careWeeklyTip] = await Promise.all([
      this.prenatalService.buildDueDashboardBundle(
        baby.id,
        userId,
        selectedWeek,
      ),
      this.careService.buildWeeklyTip(
        'due',
        userId,
        baby.id,
        undefined,
        selectedWeek,
      ),
    ]);
    const result = assembleDueHomeDashboard(
      baby,
      selectedWeek,
      prenatalBundle,
      careWeeklyTip,
    );

    await this.redis.setex(
      cacheKey,
      HomeService.DASHBOARD_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );

    return result;
  }

  async refreshQuote(
    seed = Date.now(),
    profileMode: 'born' | 'due' = 'born',
  ): Promise<{
    text: string;
    remainingRefreshCount: number;
  }> {
    const quotes = profileMode === 'due' ? allDueQuotes() : allQuotes();
    return {
      text: quotes[Math.abs(seed) % quotes.length],
      remainingRefreshCount: 3,
    };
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

    return this.milestoneService.achieveMilestone(
      userId,
      babyId,
      milestoneId,
      dto,
    );
  }

  private async buildMilestoneCard(
    babyId: string,
    weekNumber: number,
  ): Promise<HomeDashboardView['milestoneCard']> {
    return this.milestoneService.buildHomeMilestoneCard(babyId, weekNumber);
  }

  /** FAQ 按钮解析内容库 gameCode → gameId，供前端直达早教详情 */
  private async buildFaqCard(
    weekNumber: number,
  ): Promise<HomeDashboardView['faqCard']> {
    const base = pickStaticFaq(weekNumber);
    const actions = await Promise.all(
      base.actions.map(async (action) => {
        if (action.type === 'ai' || !action.target) {
          return { text: action.text, type: action.type };
        }
        if (action.target.kind === 'growth_feeding') {
          return {
            text: action.text,
            type: action.type,
            targetKind: 'growth_feeding' as const,
          };
        }
        if (action.target.kind === 'growth_sleep') {
          return {
            text: action.text,
            type: action.type,
            targetKind: 'growth_sleep' as const,
          };
        }
        if (action.target.kind === 'care_topic') {
          return {
            text: action.text,
            type: action.type,
            targetKind: 'care_topic' as const,
            careTopicCode: action.target.careTopicCode,
            sectionAnchor: action.target.sectionAnchor,
          };
        }
        const game = await this.gameRepo.findOne({
          where: {
            code: action.target.gameCode,
            status: GameStatus.PUBLISHED,
          },
        });
        return {
          text: action.text,
          type: action.type,
          targetKind: 'education_game' as const,
          gameId: game?.id,
        };
      }),
    );
    return {
      title: base.title,
      content: base.content,
      actions,
    };
  }

  private async buildGameCard(
    babyId: string,
    birthDateYmd: string,
    selectedWeek: number,
    currentWeekNumber: number,
    daysSinceBirth: number,
  ): Promise<HomeDashboardView['gameCard']> {
    const ageMonth = monthAgeInt(birthDateYmd);
    const todayYmd = HomeService.toYmd(HomeService.startOfLocalDay(new Date()));
    const todayPlan =
      (await this.planRepo.findOne({
        where: {
          babyId,
          scheduledDate: todayYmd,
          status: In([PlanStatus.JOINED, PlanStatus.INTERACTED]),
        },
        relations: ['game'],
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      })) ??
      (await this.planRepo.findOne({
        where: {
          babyId,
          scheduledDate: todayYmd,
          planType: PlanType.WEEKLY,
          status: PlanStatus.PLANNED,
        },
        relations: ['game'],
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      }));

    const planCard = HomeService.buildGameCardFromPlan(todayPlan, ageMonth);
    if (planCard) {
      return planCard;
    }

    const games = await this.gameRepo
      .createQueryBuilder('game')
      .where('game.status = :status', { status: GameStatus.PUBLISHED })
      .andWhere('game.min_age_month <= :ageMonth', { ageMonth })
      .andWhere('game.max_age_month >= :ageMonth', { ageMonth })
      .andWhere(
        '(game.review_status IS NULL OR game.review_status = :approved)',
        { approved: ContentReviewStatus.APPROVED },
      )
      .orderBy('game.sort_order', 'ASC')
      .addOrderBy('game.created_at', 'ASC')
      .getMany();
    const pickWeek =
      selectedWeek === currentWeekNumber ? currentWeekNumber : selectedWeek;
    const game = games.length > 0 ? games[pickWeek % games.length] : null;
    const fallback = pickStaticGame(pickWeek);

    return {
      id: game?.id,
      title: game?.title ?? fallback.title,
      description: game?.description ?? fallback.description,
    };
  }

  /** 今日计划关联游戏须符合当前月龄，避免改生日后仍展示新生儿游戏 */
  private static buildGameCardFromPlan(
    plan: Plan | null,
    ageMonth: number,
  ): HomeDashboardView['gameCard'] | null {
    if (!plan) {
      return null;
    }
    if (plan.game && !HomeService.gameMatchesAgeMonth(plan.game, ageMonth)) {
      return null;
    }
    return {
      id: plan.gameId ?? undefined,
      title: plan.title,
      description:
        plan.description ??
        plan.game?.description ??
        `游戏：${plan.title}；目的：亲子互动。`,
    };
  }

  private static gameMatchesAgeMonth(game: Game, ageMonth: number): boolean {
    return game.minAgeMonth <= ageMonth && game.maxAgeMonth >= ageMonth;
  }

  private async buildTodayActions(
    babyId: string,
    weekNumber: number,
  ): Promise<HomeDashboardView['todayActions']> {
    const today = HomeService.startOfLocalDay(new Date());
    const todayYmd = HomeService.toYmd(today);
    const start = today;
    const end = HomeService.addDays(today, 1);

    const [joinedPlan, weeklyPlan, sleepMinutes, feedingCount] = await Promise.all([
      this.planRepo.findOne({
        where: {
          babyId,
          scheduledDate: todayYmd,
          status: In([PlanStatus.JOINED, PlanStatus.INTERACTED]),
        },
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      }),
      this.planRepo.findOne({
        where: {
          babyId,
          scheduledDate: todayYmd,
          planType: PlanType.WEEKLY,
          status: PlanStatus.PLANNED,
        },
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      }),
      this.sumTodaySleepMinutes(babyId, start, end),
      this.feedingRepo.count({
        where: { babyId, startTime: Between(start, end) },
      }),
    ]);

    const healthActions =
      await this.healthScheduleService.getHomeHealthActions(babyId);

    const actions: HomeDashboardView['todayActions'] = healthActions.map(
      (item) => ({
        id: item.id,
        type: item.type,
        icon: item.icon,
        text: item.text,
        actionText: item.actionText,
      }),
    );

    const todayGamePlan = joinedPlan ?? weeklyPlan;
    if (todayGamePlan) {
      const done = todayGamePlan.status === PlanStatus.INTERACTED;
      actions.push({
        id: todayGamePlan.id,
        type: 'game',
        icon: 'music',
        text: `今天和宝宝试试「${todayGamePlan.title}」`,
        actionText: done ? '已完成' : '开始游戏',
        gameId: todayGamePlan.gameId ?? undefined,
      });
    } else {
      const fallback = pickStaticGame(weekNumber);
      actions.push({
        id: `static-game-${weekNumber}`,
        type: 'game',
        icon: 'music',
        text: `今天和宝宝试试「${fallback.title}」`,
        actionText: '开始游戏',
      });
    }

    if (sleepMinutes > 0) {
      actions.push({
        id: `sleep-summary-${todayYmd}`,
        type: 'sleep',
        icon: 'moon',
        text: `昨晚总睡眠 ${HomeService.formatHours(
          sleepMinutes,
        )} 小时，今天可以安排规律小睡`,
        actionText: '记录睡眠',
      });
    } else {
      actions.push({
        id: `sleep-empty-${todayYmd}`,
        type: 'sleep',
        icon: 'moon',
        text: '今天还没有睡眠记录，记录后可生成小睡建议',
        actionText: '记录睡眠',
      });
    }

    if (feedingCount > 0) {
      actions.push({
        id: `feeding-summary-${todayYmd}`,
        type: 'feeding',
        icon: 'bottle',
        text: `今天已记录 ${feedingCount} 次喂养，继续保持观察宝宝信号`,
        actionText: '记录喂养',
      });
    }

    return actions;
  }

  private async sumTodaySleepMinutes(
    babyId: string,
    start: Date,
    end: Date,
  ): Promise<number> {
    const records = await this.sleepRepo.find({
      where: { babyId, startTime: Between(start, end) },
      select: ['durationMin'],
    });
    return records.reduce((sum, item) => sum + (item.durationMin ?? 0), 0);
  }

  private static buildWeekNav(
    birthDateYmd: string,
    currentWeek: number,
    currentDayInWeek: number,
    selectedWeek: number,
  ): WeekNavItem[] {
    const startWeek = Math.max(0, currentWeek - 2);
    const endWeek = Math.max(currentWeek + 4, selectedWeek);
    const items: WeekNavItem[] = [];
    for (let week = startWeek; week <= endWeek; week += 1) {
      const startDate = HomeService.addDays(
        HomeService.parseLocalYmd(birthDateYmd),
        week * 7,
      );
      const endDate = HomeService.addDays(startDate, 6);
      const locked = week > currentWeek + 4;
      items.push({
        weekNumber: week,
        dateRange: `${startDate.getMonth() + 1}.${startDate.getDate()}-${
          endDate.getMonth() + 1
        }.${endDate.getDate()}`,
        selected: week === selectedWeek,
        completed: week < currentWeek,
        locked,
        dots: Array.from({ length: 7 }, (_, day) => {
          if (
            week < currentWeek ||
            (week === currentWeek && day < currentDayInWeek)
          ) {
            return 'past';
          }
          if (week === currentWeek && day === currentDayInWeek) {
            return 'today';
          }
          return 'future';
        }),
      });
    }
    return items;
  }

  private static buildAgeLabel(
    birthDateYmd: string,
    daysSinceBirth: number,
  ): string {
    const birth = HomeService.parseLocalYmd(birthDateYmd);
    const today = HomeService.startOfLocalDay(new Date());
    let months =
      (today.getFullYear() - birth.getFullYear()) * 12 +
      today.getMonth() -
      birth.getMonth();
    if (today.getDate() < birth.getDate()) {
      months -= 1;
    }
    months = Math.max(0, months);
    const weekInMonth = Math.floor((Math.max(0, daysSinceBirth) % 30) / 7) + 1;
    return `${months}个月第${weekInMonth}周`;
  }

  private static formatHours(minutes: number): string {
    return (minutes / 60).toFixed(1).replace(/\.0$/, '');
  }

  private static dashboardCacheKey(
    babyId: string,
    weekNumber: number,
    todayYmd: string,
  ): string {
    return `baby:${babyId}:home_dashboard:v2:${weekNumber}:${todayYmd}`;
  }

  private static parseLocalYmd(ymd: string): Date {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private static startOfLocalDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private static addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }

  private static toYmd(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate(),
    )}`;
  }
}
