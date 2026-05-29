/**
 * 辅食搭建器业务服务。
 *
 * 覆盖：本周辅食排敏计划、食物库、已吃打卡、已尝试食物。
 */
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository, DataSource } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { TosStorageService } from '../../common/media/tos-storage.service';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { Baby } from '../baby/entities/baby.entity';
import { BabyService } from '../baby/baby.service';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { FeedingRecordType } from '../feeding/enums/feeding-record-type.enum';
import { RedisService } from '../redis/redis.service';
import { monthAgeInt } from '../growth/utils/growth-date.util';
import {
  addDays,
  secondsUntilWeekEnd,
  startOfWeekMonday,
  toYmd,
} from '../education/utils/weekly-plan-schedule.util';
import { CreateCustomFoodItemDto } from './dto/create-custom-food-item.dto';
import { EatMealPlanDto } from './dto/eat-meal-plan.dto';
import { MealPlanPhotoDto } from './dto/meal-plan-photo.dto';
import { FoodItemListQueryDto } from './dto/food-item-list-query.dto';
import { LogRetroactiveTrialDto } from './dto/log-retroactive-trial.dto';
import { SolidFoodTrialDetailQueryDto } from './dto/solid-food-trial-detail-query.dto';
import {
  SolidFoodTrialFilter,
  SolidFoodTrialRecordsQueryDto,
} from './dto/solid-food-trial-records-query.dto';
import { SolidFoodWeeklyPlanQueryDto } from './dto/solid-food-weekly-plan-query.dto';
import { FoodItem } from './entities/food-item.entity';
import { MealPlan } from './entities/meal-plan.entity';
import { AllergenLevel } from './enums/allergen-level.enum';
import { FoodCategory } from './enums/food-category.enum';
import { FoodItemStatus } from './enums/food-item-status.enum';
import { FoodStage } from './enums/food-stage.enum';
import { MealPlanSource } from './enums/meal-plan-source.enum';
import { MealPlanStatus } from './enums/meal-plan-status.enum';
import { MealType } from './enums/meal-type.enum';
import { SolidFoodReaction } from './enums/solid-food-reaction.enum';

export interface FoodItemView {
  id: string;
  name: string;
  category: FoodCategory;
  categoryLabel: string;
  minAgeMonth: number;
  maxAgeMonth: number | null;
  stage: FoodStage;
  stageLabel: string;
  allergenLevel: AllergenLevel;
  allergenLabel: string;
  imageUrl: string | null;
  introTip: string | null;
  nutritionNote: string | null;
  prepareMethod: string | null;
  firstTryAmount: string | null;
  avoidWhen: string[] | null;
  safetyTips: string[] | null;
  sourceName: string | null;
  sourceUrl: string | null;
  triedCount: number;
  lastReaction: SolidFoodReaction | null;
}

export interface MealPlanItemView {
  id: string;
  planDate: string;
  weekdayLabel: string;
  mealType: MealType;
  mealTypeLabel: string;
  foodName: string;
  foodItemId: string | null;
  category: FoodCategory | null;
  categoryLabel: string;
  stageLabel: string | null;
  introTip: string | null;
  ingredients: Array<Record<string, unknown>>;
  amount: number | null;
  status: MealPlanStatus;
  source: MealPlanSource;
  isNewFood: boolean;
  reaction: SolidFoodReaction | null;
  reactionNote: string | null;
  eatenAt: string | null;
  feedingRecordId: string | null;
  note: string | null;
  photoUrl: string | null;
  photoNote: string | null;
  photoTakenAt: string | null;
}

export interface SolidFoodWeeklyPlanView {
  mode: 'born' | 'prenatal';
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
    ageMonth: number;
    weekNumber: number;
    dayInWeek: number;
    daysSinceBirth: number;
    ageLabel: string;
  };
  week: {
    startDate: string;
    endDate: string;
    title: string;
    description: string;
  };
  days: Array<{
    date: string;
    weekdayLabel: string;
    dayOfMonth: number;
    isToday: boolean;
    hasNewFood: boolean;
    hasEaten: boolean;
  }>;
  progress: {
    plannedCount: number;
    eatenCount: number;
    newFoodCount: number;
    triedFoodCount: number;
    pausedCount: number;
    abnormalCount: number;
  };
  tips: string[];
  todayPlan: MealPlanItemView | null;
  plans: MealPlanItemView[];
  emptyState?: {
    title: string;
    content: string;
  };
}

export type SolidFoodTrialSafetyStatus = 'safe' | 'observing' | 'paused';

export interface SolidFoodTrialRecordItem {
  foodKey: string;
  foodItemId: string | null;
  foodName: string;
  category: FoodCategory | null;
  categoryLabel: string | null;
  coverUrl: string | null;
  trialCount: number;
  firstTriedAt: string;
  lastTriedAt: string;
  lastReaction: SolidFoodReaction | null;
  lastReactionLabel: string;
  safetyStatus: SolidFoodTrialSafetyStatus;
  hasPhoto: boolean;
  latestPhotoUrl: string | null;
  autoPlanEligible: boolean;
}

export interface SolidFoodTrialRecordsView {
  baby: {
    id: string;
    name: string;
    ageMonth: number;
    ageLabel: string;
  };
  summary: {
    totalFoodCount: number;
    weekNewFoodCount: number;
    pausedCount: number;
    abnormalCount: number;
  };
  list: SolidFoodTrialRecordItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SolidFoodTrialAttemptItem {
  id: string;
  eatenAt: string;
  weekdayLabel: string;
  reaction: SolidFoodReaction | null;
  reactionLabel: string;
  reactionNote: string | null;
  grams: number | null;
  spoons: number | null;
  note: string | null;
  isNewFood: boolean;
  photoUrl: string | null;
  photoNote: string | null;
  photoTakenAt: string | null;
  feedingRecordId: string | null;
  source: 'plan' | 'manual';
  planDate: string;
}

export interface SolidFoodTrialDetailView {
  foodKey: string;
  foodItemId: string | null;
  foodName: string;
  categoryLabel: string | null;
  stageLabel: string | null;
  allergenLabel: string | null;
  coverUrl: string | null;
  safetyStatus: SolidFoodTrialSafetyStatus;
  trialCount: number;
  firstTriedAt: string;
  lastTriedAt: string;
  autoPlanEligible: boolean;
  introTip: string | null;
  prepareMethod: string | null;
  attempts: SolidFoodTrialAttemptItem[];
}

const RETROACTIVE_MAX_DAYS = 30;
const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const ABNORMAL_REACTIONS = [
  SolidFoodReaction.RASH,
  SolidFoodReaction.VOMIT,
  SolidFoodReaction.DIARRHEA,
  SolidFoodReaction.OTHER,
];

@Injectable()
export class NutritionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly babyService: BabyService,
    private readonly redis: RedisService,
    private readonly tosStorage: TosStorageService,
    @InjectRepository(FoodItem)
    private readonly foodItemRepo: Repository<FoodItem>,
    @InjectRepository(MealPlan)
    private readonly mealPlanRepo: Repository<MealPlan>,
  ) {}

  async getWeeklyPlan(
    userId: string,
    query: SolidFoodWeeklyPlanQueryDto,
  ): Promise<SolidFoodWeeklyPlanView> {
    const baby = await this.resolveBaby(userId, query.babyId);
    if (!baby.birthDate) {
      return NutritionService.buildPrenatalWeeklyPlanView(baby);
    }
    const ageMonth = this.assertSolidFoodReady(baby);
    const weekStart = startOfWeekMonday();
    const weekEnd = addDays(weekStart, 6);
    const cacheKey = NutritionService.weeklyPlanCacheKey(
      baby.id,
      toYmd(weekStart),
    );
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as SolidFoodWeeklyPlanView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    await this.ensureWeeklyPlans(baby, userId, ageMonth, weekStart);
    const view = await this.buildWeeklyPlanView(baby, ageMonth, weekStart, weekEnd);
    await this.redis.setex(cacheKey, secondsUntilWeekEnd(), JSON.stringify(view));
    return view;
  }

  async listFoods(
    userId: string,
    query: FoodItemListQueryDto,
  ): Promise<{ list: FoodItemView[]; total: number; page: number }> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 30;
    let ageMonth = query.ageMonth;
    if (query.babyId) {
      const baby = await this.resolveBaby(userId, query.babyId);
      ageMonth = baby.birthDate ? monthAgeInt(baby.birthDate) : ageMonth;
    }

    const qb = this.foodItemRepo
      .createQueryBuilder('food')
      .where('food.status = :status', { status: FoodItemStatus.PUBLISHED });
    NutritionService.applyApprovedContentFilter(qb);

    if (ageMonth !== undefined) {
      qb.andWhere('food.min_age_month <= :ageMonth', { ageMonth }).andWhere(
        '(food.max_age_month IS NULL OR food.max_age_month >= :ageMonth)',
        { ageMonth },
      );
    }
    if (query.category) {
      qb.andWhere('food.category = :category', { category: query.category });
    }
    if (query.keyword?.trim()) {
      qb.andWhere('food.name ILIKE :keyword', {
        keyword: `%${query.keyword.trim()}%`,
      });
    }

    const [foods, total] = await qb
      .orderBy('food.sort_order', 'ASC')
      .addOrderBy('food.created_at', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    const stats = query.babyId
      ? await this.buildFoodStats(query.babyId)
      : new Map<string, { triedCount: number; lastReaction: SolidFoodReaction | null }>();

    return {
      list: foods.map((food) => this.toFoodItemView(food, stats.get(food.name))),
      total,
      page,
    };
  }

  /**
   * 家长手动输入的食物：按名称去重后写入 food_items，供后续喂养/排敏复用。
   */
  async createOrGetCustomFoodItem(
    userId: string,
    dto: CreateCustomFoodItemDto,
  ): Promise<{ food: FoodItemView; created: boolean }> {
    const baby = await this.resolveBaby(userId, dto.babyId);
    const ageMonth = this.assertSolidFoodReady(baby);
    const name = dto.name.trim();
    if (!name) {
      throw new BusinessException(400, '食物名称不能为空');
    }

    const existing = await this.foodItemRepo
      .createQueryBuilder('food')
      .where('food.status = :status', { status: FoodItemStatus.PUBLISHED })
      .andWhere('food.name ILIKE :name', { name })
      .getOne();

    if (existing) {
      const stats = await this.buildFoodStats(baby.id);
      return {
        food: this.toFoodItemView(existing, stats.get(existing.name)),
        created: false,
      };
    }

    const saved = await this.foodItemRepo.save(
      this.foodItemRepo.create({
        code: `user-${randomUUID()}`,
        name,
        category: FoodCategory.GRAIN,
        minAgeMonth: Math.max(4, ageMonth),
        maxAgeMonth: 12,
        stage: FoodStage.PUREE,
        allergenLevel: AllergenLevel.MEDIUM,
        introTip: '家长自定义食材，首次尝试请少量并观察 3 天。',
        status: FoodItemStatus.PUBLISHED,
        reviewStatus: ContentReviewStatus.APPROVED,
        sourceName: '家长添加',
        sortOrder: 9999,
      }),
    );

    return {
      food: this.toFoodItemView(saved, undefined),
      created: true,
    };
  }

  async getTriedFoods(
    userId: string,
    query: SolidFoodWeeklyPlanQueryDto,
  ): Promise<{ list: FoodItemView[]; total: number }> {
    const result = await this.getTrialRecords(userId, {
      babyId: query.babyId,
      filter: SolidFoodTrialFilter.ALL,
      page: 1,
      pageSize: 100,
    });
    const names = result.list.map((item) => item.foodName);
    if (names.length === 0) {
      return { list: [], total: 0 };
    }
    const foods = await this.foodItemRepo.find({
      where: { name: In(names) },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
    const recordMap = new Map(result.list.map((item) => [item.foodName, item]));
    return {
      list: foods.map((food) => {
        const record = recordMap.get(food.name);
        return this.toFoodItemView(food, {
          triedCount: record?.trialCount ?? 0,
          lastReaction: record?.lastReaction ?? null,
        });
      }),
      total: foods.length,
    };
  }

  async getTrialRecords(
    userId: string,
    query: SolidFoodTrialRecordsQueryDto,
  ): Promise<SolidFoodTrialRecordsView> {
    const baby = await this.resolveBaby(userId, query.babyId);
    const ageMonth = baby.birthDate ? monthAgeInt(baby.birthDate) : 0;
    const weekAge = baby.birthDate ? computeWeekAge(baby.birthDate) : null;
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const filter = query.filter ?? SolidFoodTrialFilter.ALL;

    const aggregates = await this.buildTrialAggregates(baby.id);
    const filtered = aggregates.filter((item) =>
      NutritionService.matchTrialFilter(item, filter),
    );
    const total = filtered.length;
    const list = filtered.slice((page - 1) * pageSize, page * pageSize);

    const weekStart = startOfWeekMonday();
    const weekEnd = addDays(weekStart, 6);
    const weekStartYmd = toYmd(weekStart);
    const weekEndYmd = toYmd(weekEnd);
    const weekNewFoodCount = new Set(
      aggregates
        .flatMap((item) => item.plans)
        .filter(
          (plan) =>
            plan.isNewFood &&
            plan.planDate >= weekStartYmd &&
            plan.planDate <= weekEndYmd,
        )
        .map((plan) => NutritionService.buildFoodKey(plan)),
    ).size;

    return {
      baby: {
        id: baby.id,
        name: baby.name,
        ageMonth,
        ageLabel: weekAge
          ? NutritionService.buildAgeLabel(ageMonth, weekAge.daysSinceBirth)
          : `${ageMonth}个月`,
      },
      summary: {
        totalFoodCount: aggregates.length,
        weekNewFoodCount,
        pausedCount: aggregates.filter((item) => item.safetyStatus === 'paused')
          .length,
        abnormalCount: aggregates.filter((item) =>
          NutritionService.hasAbnormalReaction(item.lastReaction),
        ).length,
      },
      list: list.map((item) => this.toTrialRecordItem(item)),
      total,
      page,
      pageSize,
    };
  }

  async getTrialDetail(
    userId: string,
    query: SolidFoodTrialDetailQueryDto,
  ): Promise<SolidFoodTrialDetailView> {
    const baby = await this.resolveBaby(userId, query.babyId);
    const aggregates = await this.buildTrialAggregates(baby.id);
    const targetKey = NutritionService.resolveTrialFoodKey(query);
    const aggregate = aggregates.find((item) => item.foodKey === targetKey);
    if (!aggregate) {
      throw new BusinessException(404, '未找到该食物的排敏记录');
    }
    return this.toTrialDetailView(aggregate);
  }

  /** 上传计划互动照片（可与打卡解耦）。 */
  async uploadPlanPhoto(
    userId: string,
    planId: string,
    file: Express.Multer.File,
    dto: MealPlanPhotoDto,
  ): Promise<{ plan: MealPlanItemView }> {
    const plan = await this.mealPlanRepo.findOne({
      where: { id: planId },
      relations: ['foodItem'],
    });
    if (!plan) {
      throw new BusinessException(404, '辅食计划不存在');
    }
    await this.babyService.assertUserCanAccessBaby(plan.babyId, userId);

    const uploaded = await this.tosStorage.uploadSolidFoodPhoto(
      plan.babyId,
      plan.id,
      file,
    );
    const takenAt = new Date();
    plan.photoUrl = uploaded.url;
    plan.photoNote = dto.note?.trim() || null;
    plan.photoTakenAt = takenAt;

    const saved = await this.dataSource.transaction(async (manager) => {
      const mealPlan = await manager.save(MealPlan, plan);
      await this.syncPlanPhotoToFeedingRecord(manager, mealPlan);
      return mealPlan;
    });

    await Promise.all([
      this.invalidateWeeklyCache(plan.babyId, startOfWeekMonday(takenAt)),
      this.invalidateFeedingSummary(plan.babyId, takenAt),
      this.invalidateHomeDashboard(plan.babyId),
    ]);

    return { plan: this.toMealPlanItem(saved) };
  }

  /** 删除计划互动照片。 */
  async deletePlanPhoto(
    userId: string,
    planId: string,
  ): Promise<{ plan: MealPlanItemView }> {
    const plan = await this.mealPlanRepo.findOne({
      where: { id: planId },
      relations: ['foodItem'],
    });
    if (!plan) {
      throw new BusinessException(404, '辅食计划不存在');
    }
    await this.babyService.assertUserCanAccessBaby(plan.babyId, userId);

    plan.photoUrl = null;
    plan.photoNote = null;
    plan.photoTakenAt = null;

    const saved = await this.dataSource.transaction(async (manager) => {
      const mealPlan = await manager.save(MealPlan, plan);
      await this.syncPlanPhotoToFeedingRecord(manager, mealPlan);
      return mealPlan;
    });

    const refDate = saved.eatenAt ?? new Date();
    await Promise.all([
      this.invalidateWeeklyCache(plan.babyId, startOfWeekMonday(refDate)),
      this.invalidateFeedingSummary(plan.babyId, refDate),
      this.invalidateHomeDashboard(plan.babyId),
    ]);

    return { plan: this.toMealPlanItem(saved) };
  }

  async eatPlan(
    userId: string,
    planId: string,
    dto: EatMealPlanDto,
  ): Promise<{ plan: MealPlanItemView; feedingRecordId: string; showMedicalTip: boolean }> {
    const plan = await this.mealPlanRepo.findOne({
      where: { id: planId },
      relations: ['foodItem'],
    });
    if (!plan) {
      throw new BusinessException(404, '辅食计划不存在');
    }
    await this.babyService.assertUserCanAccessBaby(plan.babyId, userId);

    const reaction = dto.reaction ?? SolidFoodReaction.NONE;
    const eatenAt = dto.eatenAt ? new Date(dto.eatenAt) : new Date();
    const grams = dto.grams ?? plan.amount ?? undefined;
    if (dto.photoUrl) {
      plan.photoUrl = dto.photoUrl;
    }
    const saved = await this.dataSource.transaction(async (manager) => {
      let record = plan.feedingRecordId
        ? await manager.findOne(FeedingRecord, {
            where: { id: plan.feedingRecordId },
          })
        : null;

      const foodDetail = NutritionService.buildSolidFoodDetail(
        plan,
        reaction,
        grams ?? null,
        dto.spoons ?? null,
      );
      if (record) {
        record.startTime = eatenAt;
        record.foodDetail = foodDetail;
        record.note = dto.note?.trim() || plan.note || null;
      } else {
        record = manager.create(FeedingRecord, {
          babyId: plan.babyId,
          type: FeedingRecordType.SOLID,
          startTime: eatenAt,
          endTime: null,
          amount: null,
          foodDetail,
          note: dto.note?.trim() || plan.note || null,
        });
      }
      const feedingRecord = await manager.save(FeedingRecord, record);

      plan.status = MealPlanStatus.EATEN;
      plan.reaction = reaction;
      plan.reactionNote = dto.reactionNote?.trim() || null;
      plan.eatenAt = eatenAt;
      plan.feedingRecordId = feedingRecord.id;
      plan.amount = grams ?? plan.amount ?? null;
      if (dto.note !== undefined) {
        plan.note = dto.note.trim() || null;
      }
      const mealPlan = await manager.save(MealPlan, plan);
      return { mealPlan, feedingRecord };
    });

    await Promise.all([
      this.invalidateWeeklyCache(plan.babyId, startOfWeekMonday(eatenAt)),
      this.invalidateFeedingSummary(plan.babyId, eatenAt),
      this.invalidateHomeDashboard(plan.babyId),
    ]);

    return {
      plan: this.toMealPlanItem(saved.mealPlan),
      feedingRecordId: saved.feedingRecord.id,
      showMedicalTip: ABNORMAL_REACTIONS.includes(reaction),
    };
  }

  /**
   * 食物库补录：用户忘记当天打卡时，事后记录已尝试食物。
   * 若同日已有未打卡的同名计划，则合并为计划打卡。
   */
  async logRetroactiveTrial(
    userId: string,
    dto: LogRetroactiveTrialDto,
  ): Promise<{
    plan: MealPlanItemView;
    feedingRecordId: string;
    showMedicalTip: boolean;
    foodKey: string;
    linkedExistingPlan: boolean;
  }> {
    const baby = await this.resolveBaby(userId, dto.babyId);
    this.assertSolidFoodReady(baby);

    const food = await this.foodItemRepo.findOne({
      where: { id: dto.foodItemId },
    });
    if (!food) {
      throw new BusinessException(404, '食物不存在');
    }

    const eatenAt = new Date(dto.eatenAt);
    NutritionService.assertRetroactiveEatenAt(eatenAt);
    const planDateYmd = toYmd(eatenAt);
    const eatPayload: EatMealPlanDto = {
      reaction: dto.reaction,
      grams: dto.grams,
      spoons: dto.spoons,
      eatenAt: dto.eatenAt,
      reactionNote: dto.reactionNote,
      note: dto.note,
    };

    const pendingPlan = await this.mealPlanRepo.findOne({
      where: {
        babyId: baby.id,
        planDate: planDateYmd,
        foodItemId: food.id,
        status: MealPlanStatus.PLANNED,
      },
    });
    if (pendingPlan) {
      const linked = await this.eatPlan(userId, pendingPlan.id, eatPayload);
      return {
        ...linked,
        foodKey: food.id,
        linkedExistingPlan: true,
      };
    }

    const triedStats = await this.buildFoodStats(baby.id);
    const isNewFood = !triedStats.has(food.name);
    const reaction = dto.reaction ?? SolidFoodReaction.NONE;
    const ageMonth = monthAgeInt(baby.birthDate!);
    const grams =
      dto.grams ??
      NutritionService.parseGramHint(food.firstTryAmount) ??
      this.defaultAmount(ageMonth);

    const saved = await this.dataSource.transaction(async (manager) => {
      let mealPlan = manager.create(MealPlan, {
        babyId: baby.id,
        createdBy: userId,
        foodItemId: food.id,
        planDate: planDateYmd,
        mealType: MealType.MORNING_SNACK,
        foodName: food.name,
        ingredients: [{ name: food.name, grams }],
        amount: grams,
        status: MealPlanStatus.EATEN,
        source: MealPlanSource.MANUAL,
        isNewFood,
        reaction,
        reactionNote: dto.reactionNote?.trim() || null,
        eatenAt,
        note: dto.note?.trim() || '食物库补录',
      });
      mealPlan = await manager.save(MealPlan, mealPlan);

      const foodDetail = NutritionService.buildSolidFoodDetail(
        mealPlan,
        reaction,
        grams ?? null,
        dto.spoons ?? null,
      );
      foodDetail.retroactive = true;
      const feedingRecord = await manager.save(
        FeedingRecord,
        manager.create(FeedingRecord, {
          babyId: baby.id,
          type: FeedingRecordType.SOLID,
          startTime: eatenAt,
          endTime: null,
          amount: null,
          foodDetail,
          note: dto.note?.trim() || null,
        }),
      );

      mealPlan.feedingRecordId = feedingRecord.id;
      await manager.save(MealPlan, mealPlan);

      const fullPlan = await manager.findOne(MealPlan, {
        where: { id: mealPlan.id },
        relations: ['foodItem'],
      });
      return { mealPlan: fullPlan!, feedingRecord };
    });

    await Promise.all([
      this.invalidateWeeklyCache(baby.id, startOfWeekMonday(eatenAt)),
      this.invalidateFeedingSummary(baby.id, eatenAt),
      this.invalidateHomeDashboard(baby.id),
    ]);

    return {
      plan: this.toMealPlanItem(saved.mealPlan),
      feedingRecordId: saved.feedingRecord.id,
      showMedicalTip: ABNORMAL_REACTIONS.includes(reaction),
      foodKey: food.id,
      linkedExistingPlan: false,
    };
  }

  private async resolveBaby(userId: string, babyId?: string): Promise<Baby> {
    return babyId
      ? this.babyService.assertUserCanAccessBaby(babyId, userId)
      : this.babyService.getDefaultBabyForUser(userId);
  }

  private static buildPrenatalWeeklyPlanView(baby: Baby): SolidFoodWeeklyPlanView {
    const status = computeDueDateStatus(baby.expectedDate!);
    const weekStart = startOfWeekMonday();
    const weekEnd = addDays(weekStart, 6);

    return {
      mode: 'prenatal',
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        ageMonth: 0,
        weekNumber: 0,
        dayInWeek: 0,
        daysSinceBirth: 0,
        ageLabel: buildDueAgeLabel(status),
      },
      week: {
        startDate: toYmd(weekStart),
        endDate: toYmd(weekEnd),
        title: '辅食计划出生后再开启',
        description: '宝宝出生后满 4 个月，再开始制定排敏计划更合适。',
      },
      days: [],
      progress: {
        plannedCount: 0,
        eatenCount: 0,
        newFoodCount: 0,
        triedFoodCount: 0,
        pausedCount: 0,
        abnormalCount: 0,
      },
      tips: [],
      todayPlan: null,
      plans: [],
      emptyState: {
        title: '辅食计划出生后再开启',
        content: '宝宝出生后满 4 个月，再开始制定排敏计划更合适。',
      },
    };
  }

  private assertSolidFoodReady(baby: Baby): number {
    if (!baby.birthDate) {
      throw new BusinessException(400, '预产期模式暂不支持辅食计划');
    }
    const ageMonth = monthAgeInt(baby.birthDate);
    if (ageMonth < 4) {
      throw new BusinessException(400, '宝宝满 4 个月后再开启辅食计划更合适');
    }
    return ageMonth;
  }

  private async ensureWeeklyPlans(
    baby: Baby,
    userId: string,
    ageMonth: number,
    weekStart: Date,
  ): Promise<void> {
    const weekStartYmd = toYmd(weekStart);
    const weekEndYmd = toYmd(addDays(weekStart, 6));
    const existing = await this.mealPlanRepo.find({
      where: {
        babyId: baby.id,
        planDate: Between(weekStartYmd, weekEndYmd),
      },
    });
    if (existing.length >= 7) {
      return;
    }

    const foods = await this.pickFoodItemsForPlan(baby.id, ageMonth);
    if (foods.length === 0) {
      throw new BusinessException(404, '当前月龄暂无可推荐的辅食食材');
    }

    const existingDates = new Set(existing.map((item) => item.planDate));
    const triedStats = await this.buildFoodStats(baby.id);
    const usedThisWeek = new Set<string>();
    const plans: MealPlan[] = [];

    for (let index = 0; index < 7; index += 1) {
      const date = toYmd(addDays(weekStart, index));
      if (existingDates.has(date)) {
        continue;
      }
      const food = foods[Math.floor(index / 2) % foods.length];
      const isNewFood = !triedStats.has(food.name) && !usedThisWeek.has(food.name);
      usedThisWeek.add(food.name);
      plans.push(
        this.mealPlanRepo.create({
          babyId: baby.id,
          createdBy: userId,
          foodItemId: food.id,
          planDate: date,
          mealType: MealType.MORNING_SNACK,
          foodName: food.name,
          ingredients: [{ name: food.name, grams: this.defaultAmount(ageMonth) }],
          amount: this.defaultAmount(ageMonth),
          status: MealPlanStatus.PLANNED,
          source: MealPlanSource.GENERATED,
          isNewFood,
          note: isNewFood ? '新食物排敏日，请少量尝试并观察反应。' : '熟悉食材复习日。',
        }),
      );
    }

    if (plans.length > 0) {
      await this.mealPlanRepo.save(plans);
    }
  }

  private async pickFoodItemsForPlan(
    babyId: string,
    ageMonth: number,
  ): Promise<FoodItem[]> {
    const abnormalPlans = await this.mealPlanRepo.find({
      where: {
        babyId,
        reaction: In(ABNORMAL_REACTIONS),
      },
    });
    const blockedNames = new Set(abnormalPlans.map((plan) => plan.foodName));
    return this.foodItemRepo
      .createQueryBuilder('food')
      .where('food.status = :status', { status: FoodItemStatus.PUBLISHED })
      .andWhere('food.min_age_month <= :ageMonth', { ageMonth })
      .andWhere('(food.max_age_month IS NULL OR food.max_age_month >= :ageMonth)', {
        ageMonth,
      })
      .andWhere('food.allergen_level != :high', { high: AllergenLevel.HIGH })
      .orderBy('food.sort_order', 'ASC')
      .getMany()
      .then((items) => items.filter((item) => !blockedNames.has(item.name)));
  }

  private async buildWeeklyPlanView(
    baby: Baby,
    ageMonth: number,
    weekStart: Date,
    weekEnd: Date,
  ): Promise<SolidFoodWeeklyPlanView> {
    const plans = await this.mealPlanRepo.find({
      where: {
        babyId: baby.id,
        planDate: Between(toYmd(weekStart), toYmd(weekEnd)),
      },
      relations: ['foodItem'],
      order: { planDate: 'ASC', createdAt: 'ASC' },
    });
    const items = plans.map((plan) => this.toMealPlanItem(plan));
    const todayYmd = toYmd(new Date());
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStart, index);
      const ymd = toYmd(date);
      const dayPlans = items.filter((plan) => plan.planDate === ymd);
      return {
        date: ymd,
        weekdayLabel: WEEKDAY_LABELS[date.getDay()],
        dayOfMonth: date.getDate(),
        isToday: ymd === todayYmd,
        hasNewFood: dayPlans.some((plan) => plan.isNewFood),
        hasEaten: dayPlans.some((plan) => plan.status === MealPlanStatus.EATEN),
      };
    });
    const weekAge = computeWeekAge(baby.birthDate!);
    const trialSummary = await this.buildTrialSummary(baby.id);
    return {
      mode: 'born',
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        ageMonth,
        weekNumber: weekAge.weekNumber,
        dayInWeek: weekAge.dayInWeek,
        daysSinceBirth: weekAge.daysSinceBirth,
        ageLabel: NutritionService.buildAgeLabel(ageMonth, weekAge.daysSinceBirth),
      },
      week: {
        startDate: toYmd(weekStart),
        endDate: toYmd(weekEnd),
        title: '本周辅食计划',
        description: '按月龄推荐单一食材排敏，记录每次宝宝反应。',
      },
      days,
      progress: {
        plannedCount: items.length,
        eatenCount: items.filter((item) => item.status === MealPlanStatus.EATEN)
          .length,
        newFoodCount: items.filter((item) => item.isNewFood).length,
        triedFoodCount: trialSummary.totalFoodCount,
        pausedCount: trialSummary.pausedCount,
        abnormalCount: trialSummary.abnormalCount,
      },
      tips: [
        '新食物建议连续观察 2-3 天，每次只新增一种。',
        '如出现皮疹、反复呕吐、腹泻等异常，请停止该食物并咨询医生。',
      ],
      todayPlan: items.find((item) => item.planDate === todayYmd) ?? items[0] ?? null,
      plans: items,
    };
  }

  private async buildTrialSummary(babyId: string): Promise<{
    totalFoodCount: number;
    pausedCount: number;
    abnormalCount: number;
  }> {
    const aggregates = await this.buildTrialAggregates(babyId);
    return {
      totalFoodCount: aggregates.length,
      pausedCount: aggregates.filter((item) => item.safetyStatus === 'paused').length,
      abnormalCount: aggregates.filter((item) =>
        NutritionService.hasAbnormalReaction(item.lastReaction),
      ).length,
    };
  }

  private async buildTrialAggregates(babyId: string): Promise<
    Array<{
      foodKey: string;
      foodItemId: string | null;
      foodName: string;
      category: FoodCategory | null;
      categoryLabel: string | null;
      coverUrl: string | null;
      introTip: string | null;
      prepareMethod: string | null;
      stageLabel: string | null;
      allergenLabel: string | null;
      plans: MealPlan[];
      trialCount: number;
      firstTriedAt: Date;
      lastTriedAt: Date;
      lastReaction: SolidFoodReaction | null;
      safetyStatus: SolidFoodTrialSafetyStatus;
      hasPhoto: boolean;
      latestPhotoUrl: string | null;
      autoPlanEligible: boolean;
    }>
  > {
    const eatenPlans = await this.mealPlanRepo.find({
      where: { babyId, status: MealPlanStatus.EATEN },
      relations: ['foodItem'],
      order: { eatenAt: 'DESC', createdAt: 'DESC' },
    });
    const grouped = new Map<string, MealPlan[]>();
    eatenPlans.forEach((plan) => {
      const key = NutritionService.buildFoodKey(plan);
      const current = grouped.get(key) ?? [];
      current.push(plan);
      grouped.set(key, current);
    });

    const aggregates = [...grouped.entries()].map(([foodKey, plans]) => {
      const sorted = [...plans].sort(
        (a, b) =>
          (b.eatenAt?.getTime() ?? 0) - (a.eatenAt?.getTime() ?? 0),
      );
      const latest = sorted[0];
      const oldest = sorted[sorted.length - 1];
      const foodItem = latest.foodItem ?? oldest.foodItem ?? null;
      const hasAbnormal = sorted.some((plan) =>
        NutritionService.hasAbnormalReaction(plan.reaction ?? null),
      );
      const safetyStatus: SolidFoodTrialSafetyStatus = hasAbnormal
        ? 'paused'
        : 'safe';
      const latestPhotoPlan = sorted.find((plan) => plan.photoUrl);
      const latestPhotoUrl = latestPhotoPlan?.photoUrl ?? null;

      return {
        foodKey,
        foodItemId: latest.foodItemId ?? foodItem?.id ?? null,
        foodName: latest.foodName,
        category: foodItem?.category ?? null,
        categoryLabel: foodItem
          ? NutritionService.categoryLabel(foodItem.category)
          : null,
        coverUrl: latestPhotoUrl ?? foodItem?.imageUrl ?? null,
        introTip: foodItem?.introTip ?? null,
        prepareMethod: foodItem?.prepareMethod ?? null,
        stageLabel: foodItem
          ? NutritionService.stageLabel(foodItem.stage)
          : null,
        allergenLabel: foodItem
          ? NutritionService.allergenLabel(foodItem.allergenLevel)
          : null,
        plans: sorted,
        trialCount: sorted.length,
        firstTriedAt: oldest.eatenAt ?? oldest.createdAt,
        lastTriedAt: latest.eatenAt ?? latest.createdAt,
        lastReaction: latest.reaction ?? null,
        safetyStatus,
        hasPhoto: sorted.some((plan) => Boolean(plan.photoUrl)),
        latestPhotoUrl,
        autoPlanEligible: !hasAbnormal,
      };
    });

    return aggregates.sort(
      (a, b) => b.lastTriedAt.getTime() - a.lastTriedAt.getTime(),
    );
  }

  private toTrialRecordItem(
    aggregate: Awaited<ReturnType<NutritionService['buildTrialAggregates']>>[number],
  ): SolidFoodTrialRecordItem {
    return {
      foodKey: aggregate.foodKey,
      foodItemId: aggregate.foodItemId,
      foodName: aggregate.foodName,
      category: aggregate.category,
      categoryLabel: aggregate.categoryLabel,
      coverUrl: aggregate.coverUrl,
      trialCount: aggregate.trialCount,
      firstTriedAt: aggregate.firstTriedAt.toISOString(),
      lastTriedAt: aggregate.lastTriedAt.toISOString(),
      lastReaction: aggregate.lastReaction,
      lastReactionLabel: NutritionService.reactionLabel(aggregate.lastReaction),
      safetyStatus: aggregate.safetyStatus,
      hasPhoto: aggregate.hasPhoto,
      latestPhotoUrl: aggregate.latestPhotoUrl,
      autoPlanEligible: aggregate.autoPlanEligible,
    };
  }

  private toTrialDetailView(
    aggregate: Awaited<ReturnType<NutritionService['buildTrialAggregates']>>[number],
  ): SolidFoodTrialDetailView {
    return {
      foodKey: aggregate.foodKey,
      foodItemId: aggregate.foodItemId,
      foodName: aggregate.foodName,
      categoryLabel: aggregate.categoryLabel,
      stageLabel: aggregate.stageLabel,
      allergenLabel: aggregate.allergenLabel,
      coverUrl: aggregate.coverUrl,
      safetyStatus: aggregate.safetyStatus,
      trialCount: aggregate.trialCount,
      firstTriedAt: aggregate.firstTriedAt.toISOString(),
      lastTriedAt: aggregate.lastTriedAt.toISOString(),
      autoPlanEligible: aggregate.autoPlanEligible,
      introTip: aggregate.introTip,
      prepareMethod: aggregate.prepareMethod,
      attempts: aggregate.plans.map((plan) => this.toTrialAttemptItem(plan)),
    };
  }

  private toTrialAttemptItem(plan: MealPlan): SolidFoodTrialAttemptItem {
    const eatenAt = plan.eatenAt ?? plan.createdAt;
    const date = NutritionService.parseYmd(plan.planDate);
    const spoons =
      typeof plan.ingredients?.[0]?.spoons === 'number'
        ? (plan.ingredients[0].spoons as number)
        : null;

    return {
      id: plan.id,
      eatenAt: eatenAt.toISOString(),
      weekdayLabel: WEEKDAY_LABELS[date.getDay()],
      reaction: plan.reaction ?? null,
      reactionLabel: NutritionService.reactionLabel(plan.reaction ?? null),
      reactionNote: plan.reactionNote ?? null,
      grams: plan.amount ?? null,
      spoons,
      note: plan.note ?? null,
      isNewFood: plan.isNewFood,
      photoUrl: plan.photoUrl ?? null,
      photoNote: plan.photoNote ?? null,
      photoTakenAt: plan.photoTakenAt?.toISOString() ?? null,
      feedingRecordId: plan.feedingRecordId ?? null,
      source: plan.source === MealPlanSource.MANUAL ? 'manual' : 'plan',
      planDate: plan.planDate,
    };
  }

  private static buildFoodKey(plan: Pick<MealPlan, 'foodItemId' | 'foodName'>): string {
    return plan.foodItemId ?? `name:${plan.foodName}`;
  }

  private static resolveTrialFoodKey(
    query: SolidFoodTrialDetailQueryDto,
  ): string {
    if (query.foodKey) {
      return query.foodKey;
    }
    if (query.foodItemId) {
      return query.foodItemId;
    }
    if (query.foodName) {
      return `name:${query.foodName}`;
    }
    throw new BusinessException(400, '请提供 foodKey、foodItemId 或 foodName');
  }

  private static assertRetroactiveEatenAt(eatenAt: Date): void {
    const now = new Date();
    if (eatenAt.getTime() > now.getTime() + 60_000) {
      throw new BusinessException(400, '补录时间不能晚于当前时间');
    }
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const minDate = addDays(todayStart, -RETROACTIVE_MAX_DAYS);
    if (eatenAt < minDate) {
      throw new BusinessException(400, '仅支持补录最近 30 天内的记录');
    }
  }

  private static parseGramHint(value?: string | null): number | null {
    if (!value) {
      return null;
    }
    const matched = value.match(/(\d+)\s*g/i);
    if (!matched) {
      return null;
    }
    const grams = Number(matched[1]);
    return Number.isFinite(grams) && grams > 0 ? grams : null;
  }

  private static matchTrialFilter(
    aggregate: Awaited<ReturnType<NutritionService['buildTrialAggregates']>>[number],
    filter: SolidFoodTrialFilter,
  ): boolean {
    switch (filter) {
      case SolidFoodTrialFilter.SAFE:
        return aggregate.safetyStatus === 'safe';
      case SolidFoodTrialFilter.ABNORMAL:
        return aggregate.plans.some((plan) =>
          NutritionService.hasAbnormalReaction(plan.reaction ?? null),
        );
      case SolidFoodTrialFilter.PAUSED:
        return aggregate.safetyStatus === 'paused';
      case SolidFoodTrialFilter.ALL:
      default:
        return true;
    }
  }

  private static hasAbnormalReaction(
    reaction: SolidFoodReaction | null,
  ): boolean {
    return reaction !== null && ABNORMAL_REACTIONS.includes(reaction);
  }

  private static reactionLabel(reaction: SolidFoodReaction | null): string {
    const labels: Record<SolidFoodReaction, string> = {
      [SolidFoodReaction.NONE]: '无异常',
      [SolidFoodReaction.REFUSE]: '拒食',
      [SolidFoodReaction.RASH]: '皮疹',
      [SolidFoodReaction.VOMIT]: '呕吐',
      [SolidFoodReaction.DIARRHEA]: '腹泻',
      [SolidFoodReaction.OTHER]: '其他异常',
    };
    if (!reaction) {
      return '未记录';
    }
    return labels[reaction];
  }

  private async buildFoodStats(
    babyId: string,
  ): Promise<Map<string, { triedCount: number; lastReaction: SolidFoodReaction | null }>> {
    const eatenPlans = await this.mealPlanRepo.find({
      where: { babyId, status: MealPlanStatus.EATEN },
      order: { eatenAt: 'DESC', createdAt: 'DESC' },
    });
    const stats = new Map<
      string,
      { triedCount: number; lastReaction: SolidFoodReaction | null }
    >();
    eatenPlans.forEach((plan) => {
      const current = stats.get(plan.foodName);
      if (!current) {
        stats.set(plan.foodName, {
          triedCount: 1,
          lastReaction: plan.reaction ?? null,
        });
        return;
      }
      current.triedCount += 1;
    });
    return stats;
  }

  private toMealPlanItem(plan: MealPlan): MealPlanItemView {
    const date = NutritionService.parseYmd(plan.planDate);
    return {
      id: plan.id,
      planDate: plan.planDate,
      weekdayLabel: WEEKDAY_LABELS[date.getDay()],
      mealType: plan.mealType,
      mealTypeLabel: NutritionService.mealTypeLabel(plan.mealType),
      foodName: plan.foodName,
      foodItemId: plan.foodItemId ?? null,
      category: plan.foodItem?.category ?? null,
      categoryLabel: plan.foodItem
        ? NutritionService.categoryLabel(plan.foodItem.category)
        : '辅食',
      stageLabel: plan.foodItem
        ? NutritionService.stageLabel(plan.foodItem.stage)
        : null,
      introTip: plan.foodItem?.introTip ?? null,
      ingredients: plan.ingredients ?? [],
      amount: plan.amount ?? null,
      status: plan.status,
      source: plan.source,
      isNewFood: plan.isNewFood,
      reaction: plan.reaction ?? null,
      reactionNote: plan.reactionNote ?? null,
      eatenAt: plan.eatenAt?.toISOString() ?? null,
      feedingRecordId: plan.feedingRecordId ?? null,
      note: plan.note ?? null,
      photoUrl: plan.photoUrl ?? null,
      photoNote: plan.photoNote ?? null,
      photoTakenAt: plan.photoTakenAt?.toISOString() ?? null,
    };
  }

  private async syncPlanPhotoToFeedingRecord(
    manager: DataSource['manager'],
    plan: MealPlan,
  ): Promise<void> {
    if (!plan.feedingRecordId) {
      return;
    }
    const record = await manager.findOne(FeedingRecord, {
      where: { id: plan.feedingRecordId },
    });
    if (!record) {
      return;
    }
    const current = record.foodDetail ?? {};
    record.foodDetail = {
      ...current,
      photoUrl: plan.photoUrl ?? null,
      photoNote: plan.photoNote ?? null,
    };
    await manager.save(FeedingRecord, record);
  }

  private static buildSolidFoodDetail(
    plan: MealPlan,
    reaction: SolidFoodReaction,
    grams: number | null,
    spoons: number | null,
  ): Record<string, unknown> {
    return {
      source: 'solid_food_plan',
      mealPlanId: plan.id,
      foodItemId: plan.foodItemId ?? null,
      foodName: plan.foodName,
      grams,
      spoons,
      reaction,
      photoUrl: plan.photoUrl ?? null,
      photoNote: plan.photoNote ?? null,
    };
  }

  private toFoodItemView(
    food: FoodItem,
    stat?: { triedCount: number; lastReaction: SolidFoodReaction | null },
  ): FoodItemView {
    return {
      id: food.id,
      name: food.name,
      category: food.category,
      categoryLabel: NutritionService.categoryLabel(food.category),
      minAgeMonth: food.minAgeMonth,
      maxAgeMonth: food.maxAgeMonth ?? null,
      stage: food.stage,
      stageLabel: NutritionService.stageLabel(food.stage),
      allergenLevel: food.allergenLevel,
      allergenLabel: NutritionService.allergenLabel(food.allergenLevel),
      imageUrl: food.imageUrl ?? null,
      introTip: food.introTip ?? null,
      nutritionNote: food.nutritionNote ?? null,
      prepareMethod: food.prepareMethod ?? null,
      firstTryAmount: food.firstTryAmount ?? null,
      avoidWhen: food.avoidWhen ?? null,
      safetyTips: food.safetyTips ?? null,
      sourceName: food.sourceName ?? null,
      sourceUrl: food.sourceUrl ?? null,
      triedCount: stat?.triedCount ?? 0,
      lastReaction: stat?.lastReaction ?? null,
    };
  }

  private static applyApprovedContentFilter(
    qb: ReturnType<Repository<FoodItem>['createQueryBuilder']>,
  ): void {
    qb.andWhere(
      '(food.review_status IS NULL OR food.review_status = :approved)',
      { approved: ContentReviewStatus.APPROVED },
    );
  }

  private async invalidateWeeklyCache(babyId: string, weekStart: Date): Promise<void> {
    await this.redis.del(NutritionService.weeklyPlanCacheKey(babyId, toYmd(weekStart)));
  }

  private async invalidateFeedingSummary(babyId: string, date: Date): Promise<void> {
    await this.redis.del(`baby:${babyId}:feed_summary:${toYmd(date)}`);
  }

  private async invalidateHomeDashboard(babyId: string): Promise<void> {
    const keys = await this.redis.raw().keys(`baby:${babyId}:home_dashboard:*`);
    if (keys.length > 0) {
      await this.redis.raw().del(...keys);
    }
  }

  private defaultAmount(ageMonth: number): number {
    if (ageMonth <= 6) {
      return 15;
    }
    if (ageMonth <= 8) {
      return 25;
    }
    return 35;
  }

  private static parseYmd(ymd: string): Date {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private static buildAgeLabel(ageMonth: number, daysSinceBirth: number): string {
    const weekInMonth = Math.floor((Math.max(0, daysSinceBirth) % 30) / 7) + 1;
    return `${ageMonth}个月第${weekInMonth}周`;
  }

  private static mealTypeLabel(type: MealType): string {
    const labels: Record<MealType, string> = {
      [MealType.BREAKFAST]: '早餐',
      [MealType.MORNING_SNACK]: '上午加餐',
      [MealType.LUNCH]: '午餐',
      [MealType.AFTERNOON_SNACK]: '下午加餐',
      [MealType.DINNER]: '晚餐',
      [MealType.OTHER]: '其他',
    };
    return labels[type];
  }

  private static categoryLabel(category: FoodCategory): string {
    const labels: Record<FoodCategory, string> = {
      [FoodCategory.GRAIN]: '谷物主食',
      [FoodCategory.VEGETABLE]: '蔬菜',
      [FoodCategory.FRUIT]: '水果',
      [FoodCategory.PROTEIN]: '蛋白质',
      [FoodCategory.DAIRY]: '乳制品',
    };
    return labels[category];
  }

  private static stageLabel(stage: FoodStage): string {
    const labels: Record<FoodStage, string> = {
      [FoodStage.PUREE]: '细腻泥糊',
      [FoodStage.SOFT_LUMPY]: '软烂小颗粒',
      [FoodStage.FINGER_FOOD]: '手指食物',
    };
    return labels[stage];
  }

  private static allergenLabel(level: AllergenLevel): string {
    const labels: Record<AllergenLevel, string> = {
      [AllergenLevel.LOW]: '低敏',
      [AllergenLevel.MEDIUM]: '需观察',
      [AllergenLevel.HIGH]: '高风险',
    };
    return labels[level];
  }

  private static weeklyPlanCacheKey(babyId: string, weekStartYmd: string): string {
    return `baby:${babyId}:solid_food_weekly_plan:${weekStartYmd}`;
  }
}
