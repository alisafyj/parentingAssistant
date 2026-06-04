import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyService } from '../baby/baby.service';
import { PrenatalContentService } from '../prenatal/prenatal-content.service';
import {
  PrenatalGrowthDashboardSlice,
  PrenatalUltrasoundService,
} from './prenatal-ultrasound.service';
import { Baby } from '../baby/entities/baby.entity';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { FeedingRecordType } from '../feeding/enums/feeding-record-type.enum';
import { RedisService } from '../redis/redis.service';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { SleepQuality } from '../sleep/enums/sleep-quality.enum';
import { CreateFeedingRecordDto } from './dto/create-feeding-record.dto';
import { CreateGrowthRecordDto } from './dto/create-growth-record.dto';
import { CreateSleepRecordDto } from './dto/create-sleep-record.dto';
import { GrowthDashboardQueryDto } from './dto/growth-dashboard-query.dto';
import { GrowthRecord } from './entities/growth-record.entity';
import {
  buildAgeLabel,
  addDays,
  addMonths,
  daysBetweenInclusive,
  monthAge,
  parseLocalYmd,
  startOfLocalDay,
  toYmd,
  withHour,
} from './utils/growth-date.util';
import {
  buildSleepPatternView,
  resolveWeekStart,
} from './utils/sleep-pattern.util';
import {
  buildWhoChartReferenceLines,
  buildPointPercentile,
  readMetric,
  type GrowthMetric,
} from './utils/growth-chart.util';
import {
  durationText,
  formatMinutes,
  formatSolidDetail,
  formatTime,
  toNumberOrNull,
} from './utils/growth-format.util';

export interface GrowthRecordView {
  id: string;
  recordDate: string;
  weightKg: number | null;
  heightCm: number | null;
  headCircumCm: number | null;
  note: string | null;
  createdAt: string;
}

export interface FeedingRecordView {
  id: string;
  type: FeedingRecordType;
  startTime: string;
  endTime: string | null;
  amount: number | null;
  foodDetail: Record<string, unknown> | null;
  note: string | null;
  displayTime: string;
  displayText: string;
  photoUrl: string | null;
}

export interface SleepRecordView {
  id: string;
  startTime: string;
  endTime: string | null;
  durationMin: number | null;
  quality: SleepQuality | null;
  note: string | null;
  displayTime: string;
  displayText: string;
}

interface FeedingSummaryView {
  date: string;
  totalCount: number;
  totalAmountMl: number;
  breastCount: number;
  bottleBreastAmountMl: number;
  formulaCount: number;
  solidCount: number;
  solidSummary: string | null;
  records: FeedingRecordView[];
}

interface SleepSummaryView {
  date: string;
  totalMinutes: number;
  nightMinutes: number;
  napCount: number;
  napMinutes: number;
  records: SleepRecordView[];
}

interface GrowthChartView {
  latest: {
    weightKg: number | null;
    heightCm: number | null;
    headCircumCm: number | null;
    recordDate: string | null;
    percentiles: Record<GrowthMetric, number | null>;
  };
  charts: Record<
    GrowthMetric,
    {
      unit: string;
      points: Array<{ date: string; value: number; percentile: number | null }>;
      referenceLines: Array<{
        label: 'P3' | 'P15' | 'P50' | 'P85' | 'P97';
        points: Array<{ month: number; value: number }>;
      }>;
    }
  >;
  history: GrowthRecordView[];
}

export interface PrenatalConcernCard {
  title: string;
  body: string;
  aiPrompt?: string;
}

export interface GrowthDashboardView {
  mode: 'born' | 'prenatal';
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
    birthDate?: string | null;
    expectedDate?: string | null;
    daysUntilDue?: number | null;
    weekNumber: number;
    dayInWeek: number;
    daysSinceBirth: number;
    ageLabel: string;
  };
  feeding?: FeedingSummaryView;
  sleep?: SleepSummaryView;
  growth?: GrowthChartView;
  prenatalConcerns?: {
    pregnancyWeek: number;
    feeding: PrenatalConcernCard[];
    sleep: PrenatalConcernCard[];
    growth: PrenatalConcernCard[];
  };
  prenatalGrowth?: PrenatalGrowthDashboardSlice;
  emptyState?: {
    title: string;
    content: string;
  };
}

@Injectable()
export class GrowthService {
  private static readonly SUMMARY_CACHE_TTL_SECONDS = 60;
  private static readonly GROWTH_CHART_CACHE_TTL_SECONDS = 600;

  constructor(
    private readonly babyService: BabyService,
    private readonly prenatalContent: PrenatalContentService,
    private readonly prenatalUltrasound: PrenatalUltrasoundService,
    private readonly redis: RedisService,
    @InjectRepository(FeedingRecord)
    private readonly feedingRepo: Repository<FeedingRecord>,
    @InjectRepository(SleepRecord)
    private readonly sleepRepo: Repository<SleepRecord>,
    @InjectRepository(GrowthRecord)
    private readonly growthRepo: Repository<GrowthRecord>,
  ) {}

  async getDashboard(
    userId: string,
    query: GrowthDashboardQueryDto,
  ): Promise<GrowthDashboardView> {
    const baby = query.babyId
      ? await this.babyService.assertUserCanAccessBaby(query.babyId, userId)
      : await this.babyService.getDefaultBabyForUser(userId);

    if (!baby.birthDate) {
      if (!baby.expectedDate) {
        throw new BusinessException(
          400,
          '宝宝档案缺少预产期，请在「我的」中完善宝宝信息',
        );
      }
      const status = computeDueDateStatus(baby.expectedDate);
      const pregnancyWeek = status.pregnancyWeek ?? 20;
      const [prenatalConcerns, prenatalGrowth] = await Promise.all([
        Promise.resolve(this.prenatalContent.getWeekConcerns(pregnancyWeek)),
        this.prenatalUltrasound.buildDashboardSlice(baby.id, status),
      ]);
      return {
        mode: 'prenatal',
        baby: {
          id: baby.id,
          name: baby.name,
          gender: baby.gender,
          expectedDate: baby.expectedDate,
          daysUntilDue: status.daysUntilDue,
          weekNumber: pregnancyWeek,
          dayInWeek: status.pregnancyDayInWeek ?? 0,
          daysSinceBirth: 0,
          ageLabel: buildDueAgeLabel(status),
        },
        prenatalConcerns,
        prenatalGrowth,
      };
    }

    const today = startOfLocalDay(new Date());
    const todayYmd = toYmd(today);
    const weekAge = computeWeekAge(baby.birthDate);

    const [feeding, sleep, growth] = await Promise.all([
      this.getFeedingSummary(baby.id, today),
      this.getSleepSummary(baby.id, today),
      this.getGrowthChart(baby.id, baby.birthDate, baby.gender),
    ]);

    return {
      mode: 'born',
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        birthDate: baby.birthDate,
        weekNumber: weekAge.weekNumber,
        dayInWeek: weekAge.dayInWeek,
        daysSinceBirth: weekAge.daysSinceBirth,
        ageLabel: buildAgeLabel(
          baby.birthDate,
          weekAge.daysSinceBirth,
        ),
      },
      feeding: { ...feeding, date: todayYmd },
      sleep: { ...sleep, date: todayYmd },
      growth,
    };
  }

  async createFeedingRecord(
    userId: string,
    babyId: string,
    dto: CreateFeedingRecordDto,
  ): Promise<FeedingRecordView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const startTime = GrowthService.parseDateTime(
      dto.startTime,
      '喂养开始时间无效',
    );
    const endTime = dto.endTime
      ? GrowthService.parseDateTime(dto.endTime, '喂养结束时间无效')
      : null;

    if (endTime && endTime.getTime() < startTime.getTime()) {
      throw new BusinessException(400, '喂养结束时间不能早于开始时间');
    }

    GrowthService.assertFeedingRecordRules(dto, startTime, endTime);

    const record = await this.feedingRepo.save(
      this.feedingRepo.create({
        babyId,
        type: dto.type,
        startTime,
        endTime,
        amount: dto.amount ?? null,
        foodDetail: dto.foodDetail ?? null,
        note: dto.note?.trim() || null,
      }),
    );

    await this.invalidateAfterFeedingOrSleepWrite(babyId, startTime);
    return GrowthService.toFeedingRecordView(record);
  }

  async createSleepRecord(
    userId: string,
    babyId: string,
    dto: CreateSleepRecordDto,
  ): Promise<SleepRecordView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const startTime = GrowthService.parseDateTime(
      dto.startTime,
      '入睡时间无效',
    );
    const endTime = dto.endTime
      ? GrowthService.parseDateTime(dto.endTime, '醒来时间无效')
      : null;

    if (endTime && endTime.getTime() <= startTime.getTime()) {
      throw new BusinessException(400, '醒来时间必须晚于入睡时间');
    }

    const durationMin = endTime
      ? Math.round((endTime.getTime() - startTime.getTime()) / 60_000)
      : null;

    const record = await this.sleepRepo.save(
      this.sleepRepo.create({
        babyId,
        startTime,
        endTime,
        durationMin,
        quality: dto.quality ?? null,
        note: dto.note?.trim() || null,
      }),
    );

    await this.invalidateAfterSleepWrite(babyId, startTime, endTime);
    return GrowthService.toSleepRecordView(record);
  }

  async createGrowthRecord(
    userId: string,
    babyId: string,
    dto: CreateGrowthRecordDto,
  ): Promise<GrowthRecordView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);

    if (
      dto.weightKg === undefined &&
      dto.heightCm === undefined &&
      dto.headCircumCm === undefined
    ) {
      throw new BusinessException(400, '至少填写体重、身长、头围中的一项');
    }

    const existed = await this.growthRepo.findOne({
      where: { babyId, recordDate: dto.recordDate },
    });

    const record = await this.growthRepo.save(
      this.growthRepo.create({
        id: existed?.id,
        babyId,
        recordDate: dto.recordDate,
        weightKg: GrowthService.toDecimalString(
          dto.weightKg,
          existed?.weightKg,
        ),
        heightCm: GrowthService.toDecimalString(
          dto.heightCm,
          existed?.heightCm,
        ),
        headCircumCm: GrowthService.toDecimalString(
          dto.headCircumCm,
          existed?.headCircumCm,
        ),
        note: dto.note?.trim() || existed?.note || null,
        createdAt: existed?.createdAt,
      }),
    );

    await Promise.all([
      this.redis.del(GrowthService.growthChartCacheKey(babyId)),
      this.invalidateHomeDashboardCache(babyId),
    ]);
    return GrowthService.toGrowthRecordView(record);
  }

  private async getFeedingSummary(
    babyId: string,
    day: Date,
  ): Promise<Omit<FeedingSummaryView, 'date'>> {
    const ymd = toYmd(day);
    const cacheKey = GrowthService.feedingSummaryCacheKey(babyId, ymd);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as Omit<FeedingSummaryView, 'date'>;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const start = day;
    const end = addDays(day, 1);
    const records = await this.feedingRepo
      .createQueryBuilder('record')
      .where('record.baby_id = :babyId', { babyId })
      .andWhere('record.start_time >= :start', { start })
      .andWhere('record.start_time < :end', { end })
      .orderBy('record.start_time', 'DESC')
      .getMany();

    const result: Omit<FeedingSummaryView, 'date'> = {
      totalCount: records.length,
      totalAmountMl: records.reduce((sum, item) => sum + (item.amount ?? 0), 0),
      breastCount: records.filter(
        (item) => item.type === FeedingRecordType.BREAST,
      ).length,
      bottleBreastAmountMl: records
        .filter((item) => item.type === FeedingRecordType.BOTTLE_BREAST)
        .reduce((sum, item) => sum + (item.amount ?? 0), 0),
      formulaCount: records.filter(
        (item) => item.type === FeedingRecordType.FORMULA,
      ).length,
      solidCount: records.filter(
        (item) => item.type === FeedingRecordType.SOLID,
      ).length,
      solidSummary: GrowthService.buildSolidSummary(records),
      records: records.map(GrowthService.toFeedingRecordView),
    };

    await this.redis.setex(
      cacheKey,
      GrowthService.SUMMARY_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );
    return result;
  }

  private async getSleepSummary(
    babyId: string,
    day: Date,
  ): Promise<Omit<SleepSummaryView, 'date'>> {
    const ymd = toYmd(day);
    const cacheKey = GrowthService.sleepSummaryCacheKey(babyId, ymd);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as Omit<SleepSummaryView, 'date'>;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const start = day;
    const end = addDays(day, 1);
    const records = await this.sleepRepo
      .createQueryBuilder('record')
      .where('record.baby_id = :babyId', { babyId })
      .andWhere('record.start_time < :end', { end })
      .andWhere('(record.end_time IS NULL OR record.end_time > :start)', {
        start,
      })
      .orderBy('record.start_time', 'DESC')
      .getMany();

    const totalMinutes = records.reduce(
      (sum, item) => sum + GrowthService.overlapMinutes(item, start, end),
      0,
    );
    const nightMinutes = records.reduce(
      (sum, item) => sum + GrowthService.nightOverlapMinutes(item, day),
      0,
    );
    const napMinutes = Math.max(0, totalMinutes - nightMinutes);
    const napCount = records.filter((item) => {
      const minutes = GrowthService.overlapMinutes(item, start, end);
      const night = GrowthService.nightOverlapMinutes(item, day);
      return minutes > 0 && night < minutes;
    }).length;

    const result: Omit<SleepSummaryView, 'date'> = {
      totalMinutes,
      nightMinutes,
      napCount,
      napMinutes,
      records: records.map(GrowthService.toSleepRecordView),
    };

    await this.redis.setex(
      cacheKey,
      GrowthService.SUMMARY_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );
    return result;
  }

  async getSleepPattern(
    userId: string,
    babyId: string,
    weekOffset = 0,
  ) {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (!baby.birthDate) {
      throw new BusinessException(400, '成长模块第一版暂不支持预产期模式');
    }

    const weekStart = addDays(resolveWeekStart(new Date()), weekOffset * 7);
    const weekEnd = addDays(weekStart, 7);
    const records = await this.sleepRepo
      .createQueryBuilder('sleep')
      .where('sleep.baby_id = :babyId', { babyId })
      .andWhere('sleep.start_time < :weekEnd', { weekEnd })
      .andWhere('(sleep.end_time IS NULL OR sleep.end_time >= :weekStart)', {
        weekStart,
      })
      .orderBy('sleep.start_time', 'ASC')
      .getMany();

    const weekAge = computeWeekAge(baby.birthDate);
    return buildSleepPatternView({
      records,
      weekStart,
      weekNumber: weekAge.weekNumber,
    });
  }

  private async getGrowthChart(
    babyId: string,
    birthDate: string,
    gender: Baby['gender'],
  ): Promise<GrowthChartView> {
    const cacheKey = GrowthService.growthChartCacheKey(babyId);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as GrowthChartView;
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const since = addMonths(startOfLocalDay(new Date()), -6);
    const records = await this.growthRepo
      .createQueryBuilder('record')
      .where('record.baby_id = :babyId', { babyId })
      .andWhere('record.record_date >= :since', {
        since: toYmd(since),
      })
      .orderBy('record.record_date', 'ASC')
      .getMany();
    const history = [...records]
      .sort((a, b) => b.recordDate.localeCompare(a.recordDate))
      .map(GrowthService.toGrowthRecordView);
    const latest = GrowthService.buildLatestGrowth(records, birthDate, gender);
    const result: GrowthChartView = {
      latest,
      charts: {
        weightKg: GrowthService.buildMetricChart(
          records,
          birthDate,
          gender,
          'weightKg',
        ),
        heightCm: GrowthService.buildMetricChart(
          records,
          birthDate,
          gender,
          'heightCm',
        ),
        headCircumCm: GrowthService.buildMetricChart(
          records,
          birthDate,
          gender,
          'headCircumCm',
        ),
      },
      history,
    };

    await this.redis.setex(
      cacheKey,
      GrowthService.GROWTH_CHART_CACHE_TTL_SECONDS,
      JSON.stringify(result),
    );
    return result;
  }

  private async invalidateAfterFeedingOrSleepWrite(
    babyId: string,
    recordedAt: Date,
  ): Promise<void> {
    const ymd = toYmd(startOfLocalDay(recordedAt));
    await Promise.all([
      this.redis.del(GrowthService.feedingSummaryCacheKey(babyId, ymd)),
      this.redis.del(GrowthService.sleepSummaryCacheKey(babyId, ymd)),
      this.invalidateHomeDashboardCache(babyId),
    ]);
  }

  private async invalidateAfterSleepWrite(
    babyId: string,
    startTime: Date,
    endTime: Date | null,
  ): Promise<void> {
    const startDay = startOfLocalDay(startTime);
    const endDay = startOfLocalDay(endTime ?? new Date());
    const days = daysBetweenInclusive(startDay, endDay);
    await Promise.all([
      ...days.flatMap((day) => {
        const ymd = toYmd(day);
        return [
          this.redis.del(GrowthService.sleepSummaryCacheKey(babyId, ymd)),
          this.redis.del(GrowthService.feedingSummaryCacheKey(babyId, ymd)),
        ];
      }),
      this.invalidateHomeDashboardCache(babyId),
    ]);
  }

  private async invalidateHomeDashboardCache(babyId: string): Promise<void> {
    const keys = await this.redis.raw().keys(`baby:${babyId}:home_dashboard:*`);
    if (keys.length > 0) {
      await this.redis.raw().del(...keys);
    }
  }

  private static toFeedingRecordView(record: FeedingRecord): FeedingRecordView {
    return {
      id: record.id,
      type: record.type,
      startTime: record.startTime.toISOString(),
      endTime: record.endTime?.toISOString() ?? null,
      amount: record.amount ?? null,
      foodDetail: record.foodDetail ?? null,
      note: record.note ?? null,
      displayTime: formatTime(record.startTime),
      displayText: GrowthService.formatFeedingRecord(record),
      photoUrl: GrowthService.extractSolidPhotoUrl(record.foodDetail),
    };
  }

  private static extractSolidPhotoUrl(
    foodDetail: Record<string, unknown> | null | undefined,
  ): string | null {
    const value = foodDetail?.photoUrl;
    return typeof value === 'string' && value.trim() ? value : null;
  }

  private static toSleepRecordView(record: SleepRecord): SleepRecordView {
    return {
      id: record.id,
      startTime: record.startTime.toISOString(),
      endTime: record.endTime?.toISOString() ?? null,
      durationMin: record.durationMin ?? null,
      quality: record.quality ?? null,
      note: record.note ?? null,
      displayTime: GrowthService.formatSleepTime(record),
      displayText: GrowthService.formatSleepRecord(record),
    };
  }

  private static toGrowthRecordView(record: GrowthRecord): GrowthRecordView {
    return {
      id: record.id,
      recordDate: record.recordDate,
      weightKg: toNumberOrNull(record.weightKg),
      heightCm: toNumberOrNull(record.heightCm),
      headCircumCm: toNumberOrNull(record.headCircumCm),
      note: record.note ?? null,
      createdAt: record.createdAt.toISOString(),
    };
  }

  private static formatFeedingRecord(record: FeedingRecord): string {
    if (record.type === FeedingRecordType.FORMULA) {
      return `配方奶${record.amount ? ` ${record.amount}ml` : ''}`;
    }
    if (record.type === FeedingRecordType.BREAST) {
      return `母乳${durationText(
        record.startTime,
        record.endTime,
      )}`;
    }
    if (record.type === FeedingRecordType.BOTTLE_BREAST) {
      return `瓶喂母乳${record.amount ? ` ${record.amount}ml` : ''}`;
    }
    if (record.type === FeedingRecordType.SOLID) {
      return formatSolidDetail(record.foodDetail);
    }
    return record.amount ? `饮水 ${record.amount}ml` : '饮水/其他';
  }

  private static formatSleepRecord(record: SleepRecord): string {
    if (record.durationMin === null || record.durationMin === undefined) {
      return '正在睡';
    }
    const startHour = record.startTime.getHours();
    const type = startHour >= 20 || startHour < 8 ? '夜间睡眠' : '小睡';
    return `${type} ${formatMinutes(record.durationMin)}`;
  }

  private static formatSleepTime(record: SleepRecord): string {
    const start = formatTime(record.startTime);
    if (!record.endTime) {
      return `${start} - 进行中`;
    }
    return `${start} - ${formatTime(record.endTime)}`;
  }

  private static buildSolidSummary(records: FeedingRecord[]): string | null {
    const solid = records.find((item) => item.type === FeedingRecordType.SOLID);
    return solid ? formatSolidDetail(solid.foodDetail) : null;
  }

  private static buildLatestGrowth(
    records: GrowthRecord[],
    birthDate: string,
    gender: Baby['gender'],
  ): GrowthChartView['latest'] {
    const desc = [...records].sort((a, b) =>
      b.recordDate.localeCompare(a.recordDate),
    );
    const pick = (metric: GrowthMetric): number | null => {
      const matched = desc.find(
        (item) => readMetric(item, metric) !== null,
      );
      return matched ? readMetric(matched, metric) : null;
    };
    const pickPercentile = (metric: GrowthMetric): number | null => {
      const matched = desc.find(
        (item) => readMetric(item, metric) !== null,
      );
      if (!matched) {
        return null;
      }
      const value = readMetric(matched, metric);
      if (value === null) {
        return null;
      }
      return buildPointPercentile({
        gender,
        metric,
        ageMonths: monthAge(birthDate, matched.recordDate),
        value,
      });
    };
    return {
      weightKg: pick('weightKg'),
      heightCm: pick('heightCm'),
      headCircumCm: pick('headCircumCm'),
      recordDate: desc[0]?.recordDate ?? null,
      percentiles: {
        weightKg: pickPercentile('weightKg'),
        heightCm: pickPercentile('heightCm'),
        headCircumCm: pickPercentile('headCircumCm'),
      },
    };
  }

  private static buildMetricChart(
    records: GrowthRecord[],
    birthDate: string,
    gender: Baby['gender'],
    metric: GrowthMetric,
  ): GrowthChartView['charts'][GrowthMetric] {
    const points = records
      .map((record) => {
        const value = readMetric(record, metric);
        if (value === null) {
          return null;
        }
        return {
          date: record.recordDate,
          value,
          percentile: buildPointPercentile({
            gender,
            metric,
            ageMonths: monthAge(birthDate, record.recordDate),
            value,
          }),
        };
      })
      .filter(
        (point): point is { date: string; value: number; percentile: number } =>
          point !== null,
      );

    return {
      unit: metric === 'weightKg' ? 'kg' : 'cm',
      points,
      referenceLines: buildWhoChartReferenceLines({
        gender,
        metric,
        birthDate,
        recordDates: points.map((point) => point.date),
        monthAge,
      }),
    };
  }

  private static overlapMinutes(
    record: SleepRecord,
    start: Date,
    end: Date,
  ): number {
    const recordEnd = record.endTime ?? new Date();
    const overlapStart = Math.max(record.startTime.getTime(), start.getTime());
    const overlapEnd = Math.min(recordEnd.getTime(), end.getTime());
    return Math.max(0, Math.round((overlapEnd - overlapStart) / 60_000));
  }

  private static nightOverlapMinutes(record: SleepRecord, day: Date): number {
    const prevNightStart = withHour(addDays(day, -1), 20);
    const prevNightEnd = withHour(day, 8);
    const currentNightStart = withHour(day, 20);
    const currentNightEnd = withHour(addDays(day, 1), 8);
    return (
      GrowthService.overlapMinutes(record, prevNightStart, prevNightEnd) +
      GrowthService.overlapMinutes(record, currentNightStart, currentNightEnd)
    );
  }

  private static toDecimalString(
    value: number | undefined,
    fallback?: string | null,
  ): string | null {
    if (value === undefined) {
      return fallback ?? null;
    }
    return value.toFixed(2);
  }

  private static parseDateTime(value: string, message: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BusinessException(400, message);
    }
    return date;
  }

  /** 喂养写入业务校验：时间与奶量规则 */
  private static assertFeedingRecordRules(
    dto: CreateFeedingRecordDto,
    startTime: Date,
    endTime: Date | null,
  ): void {
    const now = Date.now();
    if (startTime.getTime() > now + 60_000) {
      throw new BusinessException(400, '喂养时间不能晚于当前时间');
    }
    if (endTime && endTime.getTime() > now + 60_000) {
      throw new BusinessException(400, '结束时间不能晚于当前时间');
    }

    const needsAmount = [
      FeedingRecordType.FORMULA,
      FeedingRecordType.BOTTLE_BREAST,
    ].includes(dto.type);
    if (needsAmount) {
      if (dto.amount === undefined || dto.amount < 1 || dto.amount > 2000) {
        throw new BusinessException(400, '请填写 1–2000 ml 的奶量');
      }
    }
  }

  private static feedingSummaryCacheKey(babyId: string, ymd: string): string {
    return `baby:${babyId}:feed_summary:${ymd}`;
  }

  private static sleepSummaryCacheKey(babyId: string, ymd: string): string {
    return `baby:${babyId}:sleep_summary:${ymd}`;
  }

  private static growthChartCacheKey(babyId: string): string {
    return `baby:${babyId}:growth_chart`;
  }
}
