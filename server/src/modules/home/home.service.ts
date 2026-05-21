import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { Baby } from '../baby/entities/baby.entity';
import { BabyService } from '../baby/baby.service';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { RedisService } from '../redis/redis.service';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { Game } from '../education/entities/game.entity';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import { Plan } from '../education/entities/plan.entity';
import { GameStatus } from '../education/enums/game-status.enum';
import { GameModule } from '../education/enums/game-module.enum';
import { PlanStatus } from '../education/enums/plan-status.enum';
import { PlanType } from '../education/enums/plan-type.enum';
import { AchieveMilestoneDto } from './dto/achieve-milestone.dto';
import { HomeDashboardQueryDto } from './dto/home-dashboard-query.dto';
import {
  allQuotes,
  pickQuote,
  pickStaticFaq,
  pickStaticGame,
  pickStaticMilestone,
} from './home.static-content';

export interface WeekNavItem {
  weekNumber: number;
  dateRange: string;
  selected: boolean;
  completed: boolean;
  locked: boolean;
  dots: Array<'past' | 'today' | 'future'>;
}

export interface HomeDashboardView {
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
  };
  faqCard: {
    title: string;
    content: string;
    actions: Array<{ text: string; type: string }>;
  };
  gameCard: {
    id?: string;
    title: string;
    description: string;
  };
  todayActions: Array<{
    id: string;
    type: 'vaccine' | 'game' | 'sleep' | 'feeding';
    icon: string;
    text: string;
    actionText: string;
  }>;
  quote: {
    text: string;
    remainingRefreshCount: number;
  };
}

@Injectable()
export class HomeService {
  private static readonly DASHBOARD_CACHE_TTL_SECONDS = 120;
  private static readonly STATIC_MILESTONE_ID_PREFIX = 'static-week-';

  constructor(
    private readonly babyService: BabyService,
    private readonly redis: RedisService,
    @InjectRepository(MilestoneEvent)
    private readonly milestoneRepo: Repository<MilestoneEvent>,
    @InjectRepository(BabyMilestone)
    private readonly babyMilestoneRepo: Repository<BabyMilestone>,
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
  ): Promise<HomeDashboardView> {
    const baby = query.babyId
      ? await this.babyService.assertUserCanAccessBaby(query.babyId, userId)
      : await this.babyService.getDefaultBabyForUser(userId);

    if (!baby.birthDate) {
      throw new BusinessException(400, '首页第一版暂不支持预产期模式');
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
        return JSON.parse(cached) as HomeDashboardView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const [milestoneCard, gameCard, todayActions] = await Promise.all([
      this.buildMilestoneCard(baby.id, selectedWeek),
      this.buildGameCard(baby.id, selectedWeek, current.daysSinceBirth),
      this.buildTodayActions(baby.id, selectedWeek),
    ]);

    const result: HomeDashboardView = {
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
      faqCard: pickStaticFaq(selectedWeek),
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

  async refreshQuote(seed = Date.now()): Promise<{
    text: string;
    remainingRefreshCount: number;
  }> {
    const quotes = allQuotes();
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

    const milestone = milestoneId.startsWith(
      HomeService.STATIC_MILESTONE_ID_PREFIX,
    )
      ? await this.ensureStaticMilestoneEvent(milestoneId)
      : await this.milestoneRepo.findOne({ where: { id: milestoneId } });

    if (!milestone) {
      throw new BusinessException(404, '里程碑不存在');
    }

    const existed = await this.babyMilestoneRepo.findOne({
      where: { babyId, milestoneEventId: milestone.id },
    });
    const today = HomeService.toYmd(HomeService.startOfLocalDay(new Date()));
    if (!existed) {
      const weekAge = computeWeekAge(baby.birthDate);
      await this.babyMilestoneRepo.save(
        this.babyMilestoneRepo.create({
          babyId,
          milestoneEventId: milestone.id,
          recordedBy: userId,
          weekNumber: weekAge.weekNumber,
          achievedDate: today,
          note: dto.note ?? null,
        }),
      );
    }

    await this.invalidateBabyDashboardCache(babyId);

    return { achieved: true, achievedDate: today };
  }

  private async buildMilestoneCard(
    babyId: string,
    weekNumber: number,
  ): Promise<HomeDashboardView['milestoneCard']> {
    const milestone = await this.milestoneRepo.findOne({
      where: { ageWeek: weekNumber },
      order: { importance: 'DESC', createdAt: 'ASC' },
    });
    const fallback = pickStaticMilestone(weekNumber);
    const id =
      milestone?.id ?? `${HomeService.STATIC_MILESTONE_ID_PREFIX}${weekNumber}`;
    const achieved = milestone
      ? await this.babyMilestoneRepo.exist({
          where: { babyId, milestoneEventId: milestone.id },
        })
      : false;

    return {
      id,
      title: fallback.title,
      content: milestone?.content ?? fallback.content,
      achieved,
      encouragement: fallback.encouragement,
    };
  }

  private async buildGameCard(
    babyId: string,
    weekNumber: number,
    daysSinceBirth: number,
  ): Promise<HomeDashboardView['gameCard']> {
    const todayYmd = HomeService.toYmd(HomeService.startOfLocalDay(new Date()));
    const todayPlan =
      (await this.planRepo.findOne({
        where: {
          babyId,
          scheduledDate: todayYmd,
          status: In([PlanStatus.JOINED, PlanStatus.INTERACTED]),
        },
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      })) ??
      (await this.planRepo.findOne({
        where: {
          babyId,
          scheduledDate: todayYmd,
          planType: PlanType.WEEKLY,
          status: PlanStatus.PLANNED,
        },
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      }));

    if (todayPlan) {
      return {
        id: todayPlan.id,
        title: todayPlan.title,
        description:
          todayPlan.description ?? `游戏：${todayPlan.title}；目的：亲子互动。`,
      };
    }

    const ageMonth = Math.max(0, Math.floor(daysSinceBirth / 30));
    const game = await this.gameRepo.findOne({
      where: {
        status: GameStatus.PUBLISHED,
        minAgeMonth: Between(0, ageMonth),
        maxAgeMonth: Between(ageMonth, 36),
      },
      order: { createdAt: 'ASC' },
    });
    const fallback = pickStaticGame(weekNumber);

    return {
      id: game?.id,
      title: game?.title ?? fallback.title,
      description: game?.description ?? fallback.description,
    };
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

    const actions: HomeDashboardView['todayActions'] = [
      {
        id: `static-vaccine-${todayYmd}`,
        type: 'vaccine',
        icon: 'syringe',
        text: '今天上午五联疫苗第 2 针，记得带接种证',
        actionText: '查看提醒',
      },
    ];

    const todayGamePlan = joinedPlan ?? weeklyPlan;
    if (todayGamePlan) {
      const done = todayGamePlan.status === PlanStatus.INTERACTED;
      actions.push({
        id: todayGamePlan.id,
        type: 'game',
        icon: 'music',
        text: `今天和宝宝试试「${todayGamePlan.title}」`,
        actionText: done ? '已完成' : '开始游戏',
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

  private async ensureStaticMilestoneEvent(
    staticId: string,
  ): Promise<MilestoneEvent> {
    const weekNumber = Number(
      staticId.replace(HomeService.STATIC_MILESTONE_ID_PREFIX, ''),
    );
    if (!Number.isInteger(weekNumber) || weekNumber < 0) {
      throw new BusinessException(400, '里程碑 ID 无效');
    }
    const content = pickStaticMilestone(weekNumber);
    const existed = await this.milestoneRepo.findOne({
      where: { ageWeek: weekNumber, content: content.content },
    });
    if (existed) {
      return existed;
    }
    return this.milestoneRepo.save(
      this.milestoneRepo.create({
        ageWeek: weekNumber,
        ageMonth: null,
        module: GameModule.SOCIAL_EMOTIONAL,
        content: content.content,
        importance: 4,
      }),
    );
  }

  private async invalidateBabyDashboardCache(babyId: string): Promise<void> {
    const keys = await this.redis.raw().keys(`baby:${babyId}:home_dashboard:*`);
    if (keys.length > 0) {
      await this.redis.raw().del(...keys);
    }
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
