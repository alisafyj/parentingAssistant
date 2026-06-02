/**
 * 疫苗与儿保健康日程：生成、查询、状态更新、首页待办
 */
import { Inject, Injectable, Logger, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Not, Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { Baby } from '../baby/entities/baby.entity';
import { BabyService } from '../baby/baby.service';
import { ReminderPreference } from '../reminder/entities/reminder-preference.entity';
import { RedisService } from '../redis/redis.service';
import { BabyHealthPlanPreference } from './entities/baby-health-plan-preference.entity';
import { BabyHealthScheduleItem } from './entities/baby-health-schedule-item.entity';
import { HealthScheduleDefinition } from './entities/health-schedule-definition.entity';
import { BabyScheduleQueryDto } from './dto/baby-schedule-query.dto';
import { CreateScheduleItemDto } from './dto/create-schedule-item.dto';
import { ListDefinitionsQueryDto } from './dto/list-definitions-query.dto';
import { UpdatePlanPreferencesDto } from './dto/update-plan-preferences.dto';
import { UpdateScheduleItemDto } from './dto/update-schedule-item.dto';
import { UpcomingScheduleQueryDto } from './dto/upcoming-schedule-query.dto';
import { VaccineClass } from './enums/vaccine-class.enum';
import {
  CLASS2_VACCINE_SERIES_KEYS,
  collectDefinitionCodesForSeries,
  HealthScheduleVaccineSeriesKey,
  HEALTH_SCHEDULE_VACCINE_SERIES,
  INFLUENZA_DEFINITION_CODE,
  resolveSeriesKeyFromCode,
  SERIES_DISABLED_SKIP_REASON,
} from './health-schedule-series.constant';
import { HealthScheduleDefinitionStatus } from './enums/health-schedule-definition-status.enum';
import { HealthScheduleItemSource } from './enums/health-schedule-item-source.enum';
import { HealthScheduleItemStatus } from './enums/health-schedule-item-status.enum';
import { HealthScheduleType } from './enums/health-schedule-type.enum';

export interface HealthScheduleItemView {
  id: string;
  babyId: string;
  definitionId: string | null;
  scheduleType: HealthScheduleType;
  title: string;
  doseLabel: string | null;
  plannedDate: string;
  actualDate: string | null;
  status: HealthScheduleItemStatus;
  source: HealthScheduleItemSource;
  postponeCount: number;
  skipReason: string | null;
  note: string | null;
  tips: string | null;
  displayText: string;
  actionText: string;
}

export interface HomeHealthActionView {
  id: string;
  type: 'vaccine' | 'checkup';
  icon: string;
  text: string;
  actionText: string;
  plannedDate: string;
  scheduleItemId: string;
}

/** 进度表 Hero：完成度与下一项 */
export interface HealthScheduleDefinitionView {
  id: string;
  code: string;
  scheduleType: HealthScheduleType;
  name: string;
  doseLabel: string | null;
  vaccineClass: VaccineClass | null;
  recommendedDayOffset: number;
  seriesKey: HealthScheduleVaccineSeriesKey | null;
  alreadyInPlan: boolean;
  tips: string | null;
}

export interface HealthScheduleSeriesOptionView {
  key: HealthScheduleVaccineSeriesKey;
  label: string;
  doseCount: number;
  enabled: boolean;
}

export interface HealthSchedulePlanPreferencesView {
  babyId: string;
  usePentavalentReplacement: boolean;
  enabledSeries: HealthScheduleVaccineSeriesKey[];
  seriesOptions: HealthScheduleSeriesOptionView[];
}

export interface HealthSchedulePreferencePreviewView {
  pendingToSkipCount: number;
}

export interface HealthSchedulePreferenceApplyView {
  ok: boolean;
  skippedCount: number;
  createdCount: number;
}

export interface HealthScheduleSummaryView {
  babyId: string;
  completedCount: number;
  totalCount: number;
  skippedCount: number;
  pendingCount: number;
  overdueCount: number;
  vaccineCompleted: number;
  vaccineTotal: number;
  checkupCompleted: number;
  checkupTotal: number;
  nextItem: HealthScheduleItemView | null;
  nextCountdownText: string | null;
  nextStatusTone: 'normal' | 'today' | 'overdue' | 'all_done';
}

const PENTAVALENT_CODES = new Set([
  'pentavalent_dose1',
  'pentavalent_dose2',
  'pentavalent_dose3',
]);

const NATIONAL_REPLACED_BY_PENTAVALENT = new Set([
  'ipv_dose1',
  'ipv_dose2',
  'dtap_dose1',
  'dtap_dose2',
  'dtap_dose3',
]);

@Injectable()
export class HealthScheduleService {
  private readonly logger = new Logger(HealthScheduleService.name);

  /** 并发生成锁，避免 list/summary 并行时重复生成导致首屏条数不全 */
  private readonly ensureScheduleLocks = new Map<string, Promise<void>>();

  constructor(
    @Inject(forwardRef(() => BabyService))
    private readonly babyService: BabyService,
    private readonly redis: RedisService,
    @InjectRepository(HealthScheduleDefinition)
    private readonly defRepo: Repository<HealthScheduleDefinition>,
    @InjectRepository(BabyHealthScheduleItem)
    private readonly itemRepo: Repository<BabyHealthScheduleItem>,
    @InjectRepository(BabyHealthPlanPreference)
    private readonly prefRepo: Repository<BabyHealthPlanPreference>,
    @InjectRepository(ReminderPreference)
    private readonly reminderPrefRepo: Repository<ReminderPreference>,
    @InjectRepository(Baby)
    private readonly babyRepo: Repository<Baby>,
  ) {}

  /** 宝宝有出生日时确保已生成日程（建档/转出生/改生日后调用） */
  async ensureScheduleForBaby(babyId: string, birthDate?: string): Promise<void> {
    const inFlight = this.ensureScheduleLocks.get(babyId);
    if (inFlight) {
      await inFlight;
      return;
    }

    const task = this.runEnsureScheduleForBaby(babyId, birthDate);
    this.ensureScheduleLocks.set(babyId, task);
    try {
      await task;
    } finally {
      if (this.ensureScheduleLocks.get(babyId) === task) {
        this.ensureScheduleLocks.delete(babyId);
      }
    }
  }

  private async runEnsureScheduleForBaby(
    babyId: string,
    birthDate?: string,
  ): Promise<void> {
    const baby = await this.babyRepo.findOne({ where: { id: babyId } });
    if (!baby?.birthDate && !birthDate) {
      return;
    }
    const date = birthDate ?? baby!.birthDate!;
    const count = await this.itemRepo.count({ where: { babyId } });
    if (count > 0) {
      return;
    }
    await this.regenerateSchedule(babyId, date);
  }

  async regenerateSchedule(babyId: string, birthDate: string): Promise<void> {
    const definitions = await this.defRepo.find({
      where: { status: HealthScheduleDefinitionStatus.ACTIVE },
      order: { sortOrder: 'ASC' },
    });

    const pref = await this.findOrCreatePlanPref(babyId);
    const selected = this.filterDefinitionsForBaby(definitions, pref);

    const existing = await this.itemRepo.find({
      where: { babyId },
      relations: ['definition'],
    });
    const finishedDefIds = new Set(
      existing
        .filter(
          (item) =>
            item.definitionId &&
            (item.status === HealthScheduleItemStatus.COMPLETED ||
              item.status === HealthScheduleItemStatus.SKIPPED),
        )
        .map((item) => item.definitionId as string),
    );

    await this.itemRepo.delete({
      babyId,
      source: HealthScheduleItemSource.GENERATED,
      status: In([
        HealthScheduleItemStatus.PENDING,
        HealthScheduleItemStatus.POSTPONED,
      ]),
    });

    const plannedByCode = this.computePlannedDates(birthDate, selected, existing);

    const toCreate: BabyHealthScheduleItem[] = [];
    for (const def of selected) {
      if (def.id && finishedDefIds.has(def.id)) {
        continue;
      }
      const alreadyDone = existing.some(
        (item) =>
          item.definitionId === def.id &&
          (item.status === HealthScheduleItemStatus.COMPLETED ||
            item.status === HealthScheduleItemStatus.SKIPPED),
      );
      if (alreadyDone) {
        continue;
      }

      const plannedDate = plannedByCode.get(def.code);
      if (!plannedDate) {
        continue;
      }

      toCreate.push(
        this.itemRepo.create({
          babyId,
          definitionId: def.id,
          scheduleType: def.scheduleType,
          title: def.name,
          doseLabel: def.doseLabel ?? null,
          plannedDate,
          status: HealthScheduleItemStatus.PENDING,
          source: HealthScheduleItemSource.GENERATED,
          postponeCount: 0,
        }),
      );
    }

    if (toCreate.length > 0) {
      await this.itemRepo.save(toCreate);
      this.logger.log(`宝宝 ${babyId} 生成健康日程 ${toCreate.length} 条`);
    }

    await this.invalidateHomeCache(babyId);
  }

  async getBabySummary(
    userId: string,
    babyId: string,
  ): Promise<HealthScheduleSummaryView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    await this.ensureScheduleForBaby(babyId);

    const items = await this.itemRepo.find({
      where: { babyId },
      relations: ['definition'],
      order: { plannedDate: 'ASC', createdAt: 'ASC' },
    });

    const today = HealthScheduleService.toYmd(new Date());

    let completedCount = 0;
    let skippedCount = 0;
    let overdueCount = 0;
    let vaccineCompleted = 0;
    let vaccineTotal = 0;
    let checkupCompleted = 0;
    let checkupTotal = 0;

    for (const item of items) {
      if (item.scheduleType === HealthScheduleType.VACCINE) {
        vaccineTotal += 1;
        if (item.status === HealthScheduleItemStatus.COMPLETED) {
          vaccineCompleted += 1;
        }
      } else {
        checkupTotal += 1;
        if (item.status === HealthScheduleItemStatus.COMPLETED) {
          checkupCompleted += 1;
        }
      }

      if (item.status === HealthScheduleItemStatus.COMPLETED) {
        completedCount += 1;
      } else if (item.status === HealthScheduleItemStatus.SKIPPED) {
        skippedCount += 1;
      } else if (
        (item.status === HealthScheduleItemStatus.PENDING ||
          item.status === HealthScheduleItemStatus.POSTPONED) &&
        item.plannedDate < today
      ) {
        overdueCount += 1;
      }
    }

    const pendingCount = items.filter(
      (item) =>
        item.status === HealthScheduleItemStatus.PENDING ||
        item.status === HealthScheduleItemStatus.POSTPONED,
    ).length;

    const nextRaw = this.pickNextScheduleItem(items, today);
    const nextItem = nextRaw ? this.toItemView(nextRaw) : null;
    const nextCountdownText = nextRaw
      ? HealthScheduleService.buildCountdownText(nextRaw.plannedDate, today)
      : null;
    const nextStatusTone = nextRaw
      ? HealthScheduleService.resolveCountdownTone(nextRaw.plannedDate, today)
      : 'all_done';

    return {
      babyId,
      completedCount,
      totalCount: items.length,
      skippedCount,
      pendingCount,
      overdueCount,
      vaccineCompleted,
      vaccineTotal,
      checkupCompleted,
      checkupTotal,
      nextItem,
      nextCountdownText,
      nextStatusTone,
    };
  }

  async listItems(
    userId: string,
    query: BabyScheduleQueryDto,
  ): Promise<HealthScheduleItemView[]> {
    await this.babyService.assertUserCanAccessBaby(query.babyId, userId);
    await this.ensureScheduleForBaby(query.babyId);

    const qb = this.itemRepo
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.definition', 'definition')
      .where('item.baby_id = :babyId', { babyId: query.babyId })
      .orderBy('item.planned_date', 'ASC')
      .addOrderBy('item.created_at', 'ASC');

    if (query.scheduleType) {
      qb.andWhere('item.schedule_type = :scheduleType', {
        scheduleType: query.scheduleType,
      });
    }
    if (query.status) {
      qb.andWhere('item.status = :status', { status: query.status });
    }

    const items = await qb.getMany();
    const baby = await this.babyRepo.findOneOrFail({ where: { id: query.babyId } });
    const birth = baby.birthDate!;

    return items
      .filter((item) => {
        if (query.fromDayOffset === undefined && query.toDayOffset === undefined) {
          return true;
        }
        const offset = HealthScheduleService.dayOffsetBetween(birth, item.plannedDate);
        if (query.fromDayOffset !== undefined && offset < query.fromDayOffset) {
          return false;
        }
        if (query.toDayOffset !== undefined && offset > query.toDayOffset) {
          return false;
        }
        return true;
      })
      .map((item) => this.toItemView(item));
  }

  async getUpcoming(
    userId: string,
    query: UpcomingScheduleQueryDto,
  ): Promise<HealthScheduleItemView[]> {
    await this.babyService.assertUserCanAccessBaby(query.babyId, userId);
    await this.ensureScheduleForBaby(query.babyId);

    const advanceDays = await this.resolveAdvanceDays(query.babyId, query.advanceDays);
    const today = HealthScheduleService.startOfLocalDay(new Date());
    const end = HealthScheduleService.addDays(today, advanceDays);

    const items = await this.itemRepo.find({
      where: {
        babyId: query.babyId,
        status: In([
          HealthScheduleItemStatus.PENDING,
          HealthScheduleItemStatus.POSTPONED,
        ]),
        plannedDate: Between(
          HealthScheduleService.toYmd(today),
          HealthScheduleService.toYmd(end),
        ),
      },
      relations: ['definition'],
      order: { plannedDate: 'ASC', createdAt: 'ASC' },
    });

    const sorted = items.sort((a, b) => {
      const typeScore = (t: HealthScheduleType) =>
        t === HealthScheduleType.VACCINE ? 0 : 1;
      const diff = typeScore(a.scheduleType) - typeScore(b.scheduleType);
      if (diff !== 0) {
        return diff;
      }
      return a.plannedDate.localeCompare(b.plannedDate);
    });

    return sorted.map((item) => this.toItemView(item));
  }

  /** 首页今日便签：最多 2 条疫苗/儿保 */
  async getHomeHealthActions(
    babyId: string,
    advanceDays?: number,
  ): Promise<HomeHealthActionView[]> {
    const baby = await this.babyRepo.findOne({ where: { id: babyId } });
    if (!baby?.birthDate) {
      return [];
    }

    await this.ensureScheduleForBaby(babyId, baby.birthDate);
    const days = await this.resolveAdvanceDays(babyId, advanceDays);
    const today = HealthScheduleService.startOfLocalDay(new Date());
    const end = HealthScheduleService.addDays(today, days);

    const items = await this.itemRepo.find({
      where: {
        babyId,
        status: In([
          HealthScheduleItemStatus.PENDING,
          HealthScheduleItemStatus.POSTPONED,
        ]),
        plannedDate: Between(
          HealthScheduleService.toYmd(today),
          HealthScheduleService.toYmd(end),
        ),
      },
      relations: ['definition'],
      order: { plannedDate: 'ASC' },
      take: 8,
    });

    const sorted = [...items].sort((a, b) => {
      const score = (item: BabyHealthScheduleItem) => {
        const typePart = item.scheduleType === HealthScheduleType.VACCINE ? 0 : 1;
        const overdue = item.plannedDate < HealthScheduleService.toYmd(today) ? 0 : 1;
        return typePart * 10 + overdue;
      };
      return score(a) - score(b) || a.plannedDate.localeCompare(b.plannedDate);
    });

    return sorted.slice(0, 2).map((item) => {
      const view = this.toItemView(item);
      return {
        id: item.id,
        scheduleItemId: item.id,
        type:
          item.scheduleType === HealthScheduleType.VACCINE ? 'vaccine' : 'checkup',
        icon: item.scheduleType === HealthScheduleType.VACCINE ? 'syringe' : 'stethoscope',
        text: view.displayText,
        actionText: '查看计划',
        plannedDate: item.plannedDate,
      };
    });
  }

  async updateItem(
    userId: string,
    itemId: string,
    dto: UpdateScheduleItemDto,
  ): Promise<HealthScheduleItemView> {
    const item = await this.itemRepo.findOne({
      where: { id: itemId },
      relations: ['definition'],
    });
    if (!item) {
      throw new BusinessException(404, '日程项不存在');
    }

    await this.babyService.assertUserCanAccessBaby(item.babyId, userId);

    if (dto.status !== undefined) {
      item.status = dto.status;
      if (dto.status === HealthScheduleItemStatus.COMPLETED) {
        item.actualDate =
          dto.actualDate ?? HealthScheduleService.toYmd(new Date());
        item.completedBy = userId;
      }
      if (dto.status === HealthScheduleItemStatus.SKIPPED) {
        item.skipReason = dto.skipReason ?? item.skipReason ?? null;
      }
    }
    if (dto.plannedDate !== undefined) {
      item.plannedDate = dto.plannedDate;
      if (dto.status === undefined) {
        item.status = HealthScheduleItemStatus.POSTPONED;
        item.postponeCount += 1;
      }
    }
    if (dto.actualDate !== undefined) {
      item.actualDate = dto.actualDate;
    }
    if (dto.note !== undefined) {
      item.note = dto.note;
    }
    if (dto.skipReason !== undefined) {
      item.skipReason = dto.skipReason;
    }

    const saved = await this.itemRepo.save(item);
    await this.invalidateHomeCache(item.babyId);
    return this.toItemView(saved);
  }

  async listDefinitions(
    userId: string,
    query: ListDefinitionsQueryDto,
  ): Promise<HealthScheduleDefinitionView[]> {
    if (query.forBabyId) {
      await this.babyService.assertUserCanAccessBaby(query.forBabyId, userId);
    }

    const qb = this.defRepo
      .createQueryBuilder('def')
      .where('def.status = :status', {
        status: HealthScheduleDefinitionStatus.ACTIVE,
      })
      .orderBy('def.sort_order', 'ASC');

    if (query.scheduleType) {
      qb.andWhere('def.schedule_type = :scheduleType', {
        scheduleType: query.scheduleType,
      });
    }
    if (query.vaccineClass) {
      qb.andWhere('def.vaccine_class = :vaccineClass', {
        vaccineClass: query.vaccineClass,
      });
    }

    const definitions = await qb.getMany();
    let inPlanDefIds = new Set<string>();

    if (query.forBabyId) {
      const existing = await this.itemRepo.find({
        where: {
          babyId: query.forBabyId,
          status: Not(HealthScheduleItemStatus.SKIPPED),
        },
        select: ['definitionId'],
      });
      inPlanDefIds = new Set(
        existing
          .map((item) => item.definitionId)
          .filter((id): id is string => Boolean(id)),
      );
    }

    return definitions.map((def) => ({
      id: def.id,
      code: def.code,
      scheduleType: def.scheduleType,
      name: def.name,
      doseLabel: def.doseLabel ?? null,
      vaccineClass: def.vaccineClass ?? null,
      recommendedDayOffset: def.recommendedDayOffset,
      seriesKey: resolveSeriesKeyFromCode(def.code),
      alreadyInPlan: inPlanDefIds.has(def.id),
      tips: def.tips ?? null,
    }));
  }

  async getPlanPreferences(
    userId: string,
    babyId: string,
  ): Promise<HealthSchedulePlanPreferencesView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const pref = await this.findOrCreatePlanPref(babyId);
    const definitions = await this.defRepo.find({
      where: { status: HealthScheduleDefinitionStatus.ACTIVE },
      select: ['code'],
    });
    const allCodes = definitions.map((d) => d.code);
    return this.buildPreferencesView(babyId, pref, allCodes);
  }

  async previewPlanPreferences(
    userId: string,
    babyId: string,
    dto: UpdatePlanPreferencesDto,
  ): Promise<HealthSchedulePreferencePreviewView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const pendingToSkipCount = await this.countPendingToSkipOnPreferenceChange(
      babyId,
      dto,
    );
    return { pendingToSkipCount };
  }

  async updatePlanPreferences(
    userId: string,
    babyId: string,
    dto: UpdatePlanPreferencesDto,
  ): Promise<HealthSchedulePreferenceApplyView> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (!baby.birthDate) {
      throw new BusinessException(400, '宝宝尚未登记出生日期');
    }

    const skippedCount = await this.countPendingToSkipOnPreferenceChange(
      babyId,
      dto,
    );
    const createdCount = await this.applyPlanPreferences(
      babyId,
      baby.birthDate,
      dto,
    );
    await this.invalidateHomeCache(babyId);

    return { ok: true, skippedCount, createdCount };
  }

  async createItem(
    userId: string,
    babyId: string,
    dto: CreateScheduleItemDto,
  ): Promise<HealthScheduleItemView> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (!baby.birthDate) {
      throw new BusinessException(400, '宝宝尚未登记出生日期');
    }

    const status = dto.status ?? HealthScheduleItemStatus.PENDING;
    if (status === HealthScheduleItemStatus.COMPLETED && !dto.actualDate) {
      throw new BusinessException(400, '补录已完成记录需填写实际日期');
    }

    let definition: HealthScheduleDefinition | null = null;
    if (dto.definitionId) {
      definition = await this.defRepo.findOne({
        where: { id: dto.definitionId },
      });
      if (!definition) {
        throw new BusinessException(404, '标准库条目不存在');
      }
      if (definition.scheduleType !== dto.scheduleType) {
        throw new BusinessException(400, '类型与标准库不一致');
      }

      const duplicate = await this.itemRepo.findOne({
        where: {
          babyId,
          definitionId: dto.definitionId,
          status: Not(HealthScheduleItemStatus.SKIPPED),
        },
      });
      if (duplicate) {
        throw new BusinessException(409, '该针次已在计划中，请勿重复添加');
      }
    } else if (!dto.title?.trim()) {
      throw new BusinessException(400, '自定义记录需填写名称');
    }

    const source =
      definition && status === HealthScheduleItemStatus.PENDING
        ? HealthScheduleItemSource.GENERATED
        : HealthScheduleItemSource.MANUAL;

    const item = this.itemRepo.create({
      babyId,
      definitionId: definition?.id ?? null,
      scheduleType: dto.scheduleType,
      title: definition?.name ?? dto.title!.trim(),
      doseLabel: definition?.doseLabel ?? dto.doseLabel ?? null,
      plannedDate: dto.plannedDate,
      actualDate:
        status === HealthScheduleItemStatus.COMPLETED
          ? dto.actualDate!
          : null,
      status,
      source,
      postponeCount: 0,
      note: dto.note ?? null,
      completedBy:
        status === HealthScheduleItemStatus.COMPLETED ? userId : null,
    });

    const saved = await this.itemRepo.save(item);
    await this.invalidateHomeCache(babyId);

    const withRel = await this.itemRepo.findOne({
      where: { id: saved.id },
      relations: ['definition'],
    });
    return this.toItemView(withRel!);
  }

  /** 提醒 mock 推送：取 advanceDays 后计划日的待办 */
  async getPushCandidates(
    babyId: string,
    advanceDays: number,
    scheduleType?: HealthScheduleType,
  ): Promise<HealthScheduleItemView[]> {
    const target = HealthScheduleService.addDays(
      HealthScheduleService.startOfLocalDay(new Date()),
      advanceDays,
    );
    const ymd = HealthScheduleService.toYmd(target);

    const where: Record<string, unknown> = {
      babyId,
      plannedDate: ymd,
      status: In([
        HealthScheduleItemStatus.PENDING,
        HealthScheduleItemStatus.POSTPONED,
      ]),
    };
    if (scheduleType) {
      where.scheduleType = scheduleType;
    }

    const items = await this.itemRepo.find({
      where: where as never,
      relations: ['definition'],
    });
    return items.map((item) => this.toItemView(item));
  }

  private async applyPlanPreferences(
    babyId: string,
    birthDate: string,
    dto: UpdatePlanPreferencesDto,
  ): Promise<number> {
    const definitions = await this.defRepo.find({
      where: { status: HealthScheduleDefinitionStatus.ACTIVE },
    });
    const allCodes = definitions.map((d) => d.code);
    const prevPref = await this.findOrCreatePlanPref(babyId);
    const prevEnabled = this.resolveEnabledSeries(prevPref, allCodes);
    const nextDisabled = this.buildDisabledCodesFromEnabled(
      allCodes,
      dto.enabledSeries,
    );

    const pref = await this.findOrCreatePlanPref(babyId);
    pref.usePentavalentReplacement = dto.usePentavalentReplacement;
    pref.disabledDefinitionCodes = nextDisabled;
    await this.prefRepo.save(pref);

    const newlyDisabledCodes = new Set(
      nextDisabled.filter((code) => !prevPref.disabledDefinitionCodes.includes(code)),
    );
    const newlyEnabledSeries = CLASS2_VACCINE_SERIES_KEYS.filter(
      (key) =>
        dto.enabledSeries.includes(key) && !prevEnabled.includes(key),
    );

    if (newlyDisabledCodes.size > 0) {
      const pendingItems = await this.itemRepo.find({
        where: {
          babyId,
          source: HealthScheduleItemSource.GENERATED,
          status: In([
            HealthScheduleItemStatus.PENDING,
            HealthScheduleItemStatus.POSTPONED,
          ]),
        },
        relations: ['definition'],
      });

      const toSkip = pendingItems.filter(
        (item) =>
          item.definition?.code &&
          newlyDisabledCodes.has(item.definition.code),
      );
      for (const item of toSkip) {
        item.status = HealthScheduleItemStatus.SKIPPED;
        item.skipReason = SERIES_DISABLED_SKIP_REASON;
      }
      if (toSkip.length > 0) {
        await this.itemRepo.save(toSkip);
      }
    }

    if (newlyEnabledSeries.length > 0) {
      const codesToRestore = new Set<string>();
      for (const seriesKey of newlyEnabledSeries) {
        for (const code of collectDefinitionCodesForSeries(seriesKey, allCodes)) {
          codesToRestore.add(code);
        }
      }

      const skippedBySeries = await this.itemRepo.find({
        where: {
          babyId,
          source: HealthScheduleItemSource.GENERATED,
          status: HealthScheduleItemStatus.SKIPPED,
          skipReason: SERIES_DISABLED_SKIP_REASON,
        },
        relations: ['definition'],
      });

      const toRemove = skippedBySeries.filter(
        (item) =>
          item.definition?.code && codesToRestore.has(item.definition.code),
      );
      if (toRemove.length > 0) {
        await this.itemRepo.remove(toRemove);
      }
    }

    const beforeCount = await this.itemRepo.count({ where: { babyId } });
    await this.regenerateSchedule(babyId, birthDate);
    const afterCount = await this.itemRepo.count({ where: { babyId } });
    return Math.max(0, afterCount - beforeCount);
  }

  private async countPendingToSkipOnPreferenceChange(
    babyId: string,
    dto: UpdatePlanPreferencesDto,
  ): Promise<number> {
    const definitions = await this.defRepo.find({
      where: { status: HealthScheduleDefinitionStatus.ACTIVE },
    });
    const allCodes = definitions.map((d) => d.code);
    const pref = await this.findOrCreatePlanPref(babyId);
    const nextDisabled = this.buildDisabledCodesFromEnabled(
      allCodes,
      dto.enabledSeries,
    );
    const newlyDisabledCodes = new Set(
      nextDisabled.filter((code) => !pref.disabledDefinitionCodes.includes(code)),
    );
    if (newlyDisabledCodes.size === 0) {
      return 0;
    }

    const pendingItems = await this.itemRepo.find({
      where: {
        babyId,
        source: HealthScheduleItemSource.GENERATED,
        status: In([
          HealthScheduleItemStatus.PENDING,
          HealthScheduleItemStatus.POSTPONED,
        ]),
      },
      relations: ['definition'],
    });

    return pendingItems.filter(
      (item) =>
        item.definition?.code && newlyDisabledCodes.has(item.definition.code),
    ).length;
  }

  private buildDisabledCodesFromEnabled(
    allCodes: string[],
    enabledSeries: HealthScheduleVaccineSeriesKey[],
  ): string[] {
    const enabled = new Set(enabledSeries);
    const disabled: string[] = [];
    for (const key of CLASS2_VACCINE_SERIES_KEYS) {
      if (!enabled.has(key)) {
        disabled.push(...collectDefinitionCodesForSeries(key, allCodes));
      }
    }
    return [...new Set(disabled)];
  }

  private resolveEnabledSeries(
    pref: BabyHealthPlanPreference,
    allCodes: string[],
  ): HealthScheduleVaccineSeriesKey[] {
    const disabled = new Set(pref.disabledDefinitionCodes ?? []);
    return CLASS2_VACCINE_SERIES_KEYS.filter((key) => {
      const codes = collectDefinitionCodesForSeries(key, allCodes);
      return codes.some((code) => !disabled.has(code));
    });
  }

  private buildPreferencesView(
    babyId: string,
    pref: BabyHealthPlanPreference,
    allCodes: string[],
  ): HealthSchedulePlanPreferencesView {
    const enabledSeries = this.resolveEnabledSeries(pref, allCodes);

    return {
      babyId,
      usePentavalentReplacement: pref.usePentavalentReplacement,
      enabledSeries,
      seriesOptions: CLASS2_VACCINE_SERIES_KEYS.map((key) => ({
        key,
        label: HEALTH_SCHEDULE_VACCINE_SERIES[key].label,
        doseCount: HEALTH_SCHEDULE_VACCINE_SERIES[key].doseCount,
        enabled: enabledSeries.includes(key),
      })),
    };
  }

  private filterDefinitionsForBaby(
    definitions: HealthScheduleDefinition[],
    pref: BabyHealthPlanPreference,
  ): HealthScheduleDefinition[] {
    const disabled = new Set(pref.disabledDefinitionCodes ?? []);
    const usePenta = pref.usePentavalentReplacement;
    const hasPenta = definitions.some(
      (d) => PENTAVALENT_CODES.has(d.code) && !disabled.has(d.code),
    );

    return definitions.filter((def) => {
      if (disabled.has(def.code)) {
        return false;
      }
      if (!def.defaultSelected) {
        return def.code === INFLUENZA_DEFINITION_CODE;
      }
      if (
        usePenta &&
        hasPenta &&
        def.planGroup === 'primary_infant_series' &&
        def.planRole === 'national' &&
        NATIONAL_REPLACED_BY_PENTAVALENT.has(def.code)
      ) {
        return false;
      }
      return true;
    });
  }

  private computePlannedDates(
    birthDate: string,
    definitions: HealthScheduleDefinition[],
    existing: BabyHealthScheduleItem[],
  ): Map<string, string> {
    const map = new Map<string, string>();
    const birth = HealthScheduleService.parseYmd(birthDate);

    const completedByCode = new Map<string, string>();
    for (const item of existing) {
      if (
        item.definition?.code &&
        item.status === HealthScheduleItemStatus.COMPLETED &&
        item.actualDate
      ) {
        completedByCode.set(item.definition.code, item.actualDate);
      }
    }

    const sorted = [...definitions].sort(
      (a, b) => a.recommendedDayOffset - b.recommendedDayOffset,
    );

    for (const def of sorted) {
      let planned = HealthScheduleService.addDaysToYmd(
        birthDate,
        def.recommendedDayOffset,
      );

      if (def.dependsOnCode && def.minIntervalDays) {
        const prev =
          map.get(def.dependsOnCode) ??
          completedByCode.get(def.dependsOnCode);
        if (prev) {
          const minDate = HealthScheduleService.addDaysToYmd(
            prev,
            def.minIntervalDays,
          );
          if (minDate > planned) {
            planned = minDate;
          }
        }
      }

      map.set(def.code, planned);
    }

    return map;
  }

  private async findOrCreatePlanPref(
    babyId: string,
  ): Promise<BabyHealthPlanPreference> {
    let pref = await this.prefRepo.findOne({ where: { babyId } });
    if (!pref) {
      pref = this.prefRepo.create({
        babyId,
        usePentavalentReplacement: true,
        disabledDefinitionCodes: [INFLUENZA_DEFINITION_CODE],
      });
      pref = await this.prefRepo.save(pref);
    }
    return pref;
  }

  private async resolveAdvanceDays(
    babyId: string,
    override?: number,
  ): Promise<number> {
    if (override !== undefined) {
      return Math.min(3, Math.max(0, override));
    }
    const reminder = await this.reminderPrefRepo.findOne({ where: { babyId } });
    if (reminder) {
      return Math.min(3, Math.max(0, reminder.advanceDays));
    }
    return 1;
  }

  private toItemView(item: BabyHealthScheduleItem): HealthScheduleItemView {
    const tips = item.definition?.tips ?? null;
    const dose = item.doseLabel ? ` ${item.doseLabel}` : '';
    const timeLabel = HealthScheduleService.buildTimeLabel(item.plannedDate);
    const prefix =
      item.scheduleType === HealthScheduleType.CHECKUP ? '儿保' : '';
    const displayText =
      item.scheduleType === HealthScheduleType.VACCINE
        ? `${timeLabel}${item.title}${dose}，${tips ?? '记得带接种证'}`
        : `${timeLabel}${prefix}${item.title}，${tips ?? '带好儿童保健手册'}`;

    return {
      id: item.id,
      babyId: item.babyId,
      definitionId: item.definitionId ?? null,
      scheduleType: item.scheduleType,
      title: item.title,
      doseLabel: item.doseLabel ?? null,
      plannedDate: item.plannedDate,
      actualDate: item.actualDate ?? null,
      status: item.status,
      source: item.source,
      postponeCount: item.postponeCount,
      skipReason: item.skipReason ?? null,
      note: item.note ?? null,
      tips,
      displayText,
      actionText: '查看计划',
    };
  }

  /** 下一项：优先最早逾期，否则按计划日；疫苗优先于儿保 */
  private pickNextScheduleItem(
    items: BabyHealthScheduleItem[],
    todayYmd: string,
  ): BabyHealthScheduleItem | null {
    const open = items.filter(
      (item) =>
        item.status === HealthScheduleItemStatus.PENDING ||
        item.status === HealthScheduleItemStatus.POSTPONED,
    );
    if (open.length === 0) {
      return null;
    }

    const overdue = open
      .filter((item) => item.plannedDate < todayYmd)
      .sort((a, b) => this.compareNextItem(a, b, todayYmd));
    if (overdue.length > 0) {
      return overdue[0];
    }

    const upcoming = [...open].sort((a, b) =>
      this.compareNextItem(a, b, todayYmd),
    );
    return upcoming[0] ?? null;
  }

  private compareNextItem(
    a: BabyHealthScheduleItem,
    b: BabyHealthScheduleItem,
    todayYmd: string,
  ): number {
    const aOver = a.plannedDate < todayYmd ? 0 : 1;
    const bOver = b.plannedDate < todayYmd ? 0 : 1;
    if (aOver !== bOver) {
      return aOver - bOver;
    }
    const typeScore = (t: HealthScheduleType) =>
      t === HealthScheduleType.VACCINE ? 0 : 1;
    const typeDiff = typeScore(a.scheduleType) - typeScore(b.scheduleType);
    if (typeDiff !== 0) {
      return typeDiff;
    }
    return a.plannedDate.localeCompare(b.plannedDate);
  }

  private static buildCountdownText(plannedDate: string, todayYmd: string): string {
    const planned = HealthScheduleService.parseYmd(plannedDate).getTime();
    const today = HealthScheduleService.parseYmd(todayYmd).getTime();
    const diffDays = Math.round((planned - today) / (24 * 60 * 60 * 1000));
    if (diffDays < 0) {
      return `已逾期 ${Math.abs(diffDays)} 天`;
    }
    if (diffDays === 0) {
      return '今天';
    }
    if (diffDays === 1) {
      return '明天';
    }
    return `还有 ${diffDays} 天`;
  }

  private static resolveCountdownTone(
    plannedDate: string,
    todayYmd: string,
  ): 'normal' | 'today' | 'overdue' {
    if (plannedDate < todayYmd) {
      return 'overdue';
    }
    if (plannedDate === todayYmd) {
      return 'today';
    }
    return 'normal';
  }

  private async invalidateHomeCache(babyId: string): Promise<void> {
    const keys = await this.redis.raw().keys(`baby:${babyId}:home_dashboard:*`);
    if (keys.length > 0) {
      await this.redis.raw().del(...keys);
    }
  }

  private static buildTimeLabel(plannedDate: string): string {
    const today = HealthScheduleService.toYmd(new Date());
    if (plannedDate === today) {
      return '今天';
    }
    const tomorrow = HealthScheduleService.toYmd(
      HealthScheduleService.addDays(HealthScheduleService.startOfLocalDay(new Date()), 1),
    );
    if (plannedDate === tomorrow) {
      return '明天';
    }
    return `${plannedDate.slice(5).replace('-', '月')}日`;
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
    const y = date.getFullYear();
    const m = `${date.getMonth() + 1}`.padStart(2, '0');
    const d = `${date.getDate()}`.padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private static parseYmd(ymd: string): Date {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  private static addDaysToYmd(ymd: string, days: number): string {
    const base = HealthScheduleService.parseYmd(ymd);
    return HealthScheduleService.toYmd(HealthScheduleService.addDays(base, days));
  }

  private static dayOffsetBetween(birthYmd: string, targetYmd: string): number {
    const birth = HealthScheduleService.parseYmd(birthYmd).getTime();
    const target = HealthScheduleService.parseYmd(targetYmd).getTime();
    return Math.round((target - birth) / (24 * 60 * 60 * 1000));
  }
}
