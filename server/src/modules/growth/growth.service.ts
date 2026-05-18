import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyService } from '../baby/baby.service';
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

type GrowthMetric = 'weightKg' | 'heightCm' | 'headCircumCm';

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
  };
  charts: Record<
    GrowthMetric,
    {
      unit: string;
      points: Array<{ date: string; value: number }>;
      referenceLines: Array<{
        label: 'P15' | 'P50' | 'P85';
        points: Array<{ month: number; value: number }>;
      }>;
    }
  >;
  history: GrowthRecordView[];
}

export interface GrowthDashboardView {
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
    weekNumber: number;
    dayInWeek: number;
    daysSinceBirth: number;
    ageLabel: string;
  };
  feeding: FeedingSummaryView;
  sleep: SleepSummaryView;
  growth: GrowthChartView;
}

@Injectable()
export class GrowthService {
  private static readonly SUMMARY_CACHE_TTL_SECONDS = 60;
  private static readonly GROWTH_CHART_CACHE_TTL_SECONDS = 600;

  constructor(
    private readonly babyService: BabyService,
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
      throw new BusinessException(400, '成长模块第一版暂不支持预产期模式');
    }

    const today = GrowthService.startOfLocalDay(new Date());
    const todayYmd = GrowthService.toYmd(today);
    const weekAge = computeWeekAge(baby.birthDate);

    const [feeding, sleep, growth] = await Promise.all([
      this.getFeedingSummary(baby.id, today),
      this.getSleepSummary(baby.id, today),
      this.getGrowthChart(baby.id, baby.birthDate),
    ]);

    return {
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
        weekNumber: weekAge.weekNumber,
        dayInWeek: weekAge.dayInWeek,
        daysSinceBirth: weekAge.daysSinceBirth,
        ageLabel: GrowthService.buildAgeLabel(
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
    const ymd = GrowthService.toYmd(day);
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
    const end = GrowthService.addDays(day, 1);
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
      breastCount: records.filter((item) =>
        [FeedingRecordType.BREAST, FeedingRecordType.BOTTLE_BREAST].includes(
          item.type,
        ),
      ).length,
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
    const ymd = GrowthService.toYmd(day);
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
    const end = GrowthService.addDays(day, 1);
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

  private async getGrowthChart(
    babyId: string,
    birthDate: string,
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

    const since = GrowthService.addMonths(
      GrowthService.startOfLocalDay(new Date()),
      -6,
    );
    const records = await this.growthRepo
      .createQueryBuilder('record')
      .where('record.baby_id = :babyId', { babyId })
      .andWhere('record.record_date >= :since', {
        since: GrowthService.toYmd(since),
      })
      .orderBy('record.record_date', 'ASC')
      .getMany();
    const history = [...records]
      .sort((a, b) => b.recordDate.localeCompare(a.recordDate))
      .map(GrowthService.toGrowthRecordView);
    const latest = GrowthService.buildLatestGrowth(records);
    const result: GrowthChartView = {
      latest,
      charts: {
        weightKg: GrowthService.buildMetricChart(
          records,
          birthDate,
          'weightKg',
        ),
        heightCm: GrowthService.buildMetricChart(
          records,
          birthDate,
          'heightCm',
        ),
        headCircumCm: GrowthService.buildMetricChart(
          records,
          birthDate,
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
    const ymd = GrowthService.toYmd(GrowthService.startOfLocalDay(recordedAt));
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
    const startDay = GrowthService.startOfLocalDay(startTime);
    const endDay = GrowthService.startOfLocalDay(endTime ?? new Date());
    const days = GrowthService.daysBetweenInclusive(startDay, endDay);
    await Promise.all([
      ...days.flatMap((day) => {
        const ymd = GrowthService.toYmd(day);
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
      displayTime: GrowthService.formatTime(record.startTime),
      displayText: GrowthService.formatFeedingRecord(record),
    };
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
      weightKg: GrowthService.toNumberOrNull(record.weightKg),
      heightCm: GrowthService.toNumberOrNull(record.heightCm),
      headCircumCm: GrowthService.toNumberOrNull(record.headCircumCm),
      note: record.note ?? null,
      createdAt: record.createdAt.toISOString(),
    };
  }

  private static formatFeedingRecord(record: FeedingRecord): string {
    if (record.type === FeedingRecordType.FORMULA) {
      return `配方奶${record.amount ? ` ${record.amount}ml` : ''}`;
    }
    if (record.type === FeedingRecordType.BREAST) {
      return `母乳${GrowthService.durationText(
        record.startTime,
        record.endTime,
      )}`;
    }
    if (record.type === FeedingRecordType.BOTTLE_BREAST) {
      return `瓶喂母乳${record.amount ? ` ${record.amount}ml` : ''}`;
    }
    if (record.type === FeedingRecordType.SOLID) {
      return GrowthService.formatSolidDetail(record.foodDetail);
    }
    return record.amount ? `饮水 ${record.amount}ml` : '饮水/其他';
  }

  private static formatSleepRecord(record: SleepRecord): string {
    if (record.durationMin === null || record.durationMin === undefined) {
      return '正在睡';
    }
    const startHour = record.startTime.getHours();
    const type = startHour >= 20 || startHour < 8 ? '夜间睡眠' : '小睡';
    return `${type} ${GrowthService.formatMinutes(record.durationMin)}`;
  }

  private static formatSleepTime(record: SleepRecord): string {
    const start = GrowthService.formatTime(record.startTime);
    if (!record.endTime) {
      return `${start} - 进行中`;
    }
    return `${start} - ${GrowthService.formatTime(record.endTime)}`;
  }

  private static buildSolidSummary(records: FeedingRecord[]): string | null {
    const solid = records.find((item) => item.type === FeedingRecordType.SOLID);
    return solid ? GrowthService.formatSolidDetail(solid.foodDetail) : null;
  }

  private static formatSolidDetail(
    detail?: Record<string, unknown> | null,
  ): string {
    if (!detail) {
      return '辅食';
    }
    const foodName = GrowthService.stringField(detail, 'foodName') ?? '辅食';
    const spoons = GrowthService.numberField(detail, 'spoons');
    const grams = GrowthService.numberField(detail, 'grams');
    if (spoons !== null) {
      return `${foodName} ${spoons}勺`;
    }
    if (grams !== null) {
      return `${foodName} ${grams}g`;
    }
    return foodName;
  }

  private static stringField(
    data: Record<string, unknown>,
    key: string,
  ): string | null {
    const value = data[key];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }

  private static numberField(
    data: Record<string, unknown>,
    key: string,
  ): number | null {
    const value = data[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private static buildLatestGrowth(
    records: GrowthRecord[],
  ): GrowthChartView['latest'] {
    const desc = [...records].sort((a, b) =>
      b.recordDate.localeCompare(a.recordDate),
    );
    const pick = (metric: GrowthMetric): number | null => {
      const matched = desc.find(
        (item) => GrowthService.readMetric(item, metric) !== null,
      );
      return matched ? GrowthService.readMetric(matched, metric) : null;
    };
    return {
      weightKg: pick('weightKg'),
      heightCm: pick('heightCm'),
      headCircumCm: pick('headCircumCm'),
      recordDate: desc[0]?.recordDate ?? null,
    };
  }

  private static buildMetricChart(
    records: GrowthRecord[],
    birthDate: string,
    metric: GrowthMetric,
  ): GrowthChartView['charts'][GrowthMetric] {
    const points = records
      .map((record) => ({
        date: record.recordDate,
        value: GrowthService.readMetric(record, metric),
      }))
      .filter(
        (point): point is { date: string; value: number } =>
          point.value !== null,
      );

    return {
      unit: metric === 'weightKg' ? 'kg' : 'cm',
      points,
      referenceLines: GrowthService.buildStaticReferenceLines(
        GrowthService.monthAge(birthDate),
        metric,
      ),
    };
  }

  private static buildStaticReferenceLines(
    currentMonth: number,
    metric: GrowthMetric,
  ): GrowthChartView['charts'][GrowthMetric]['referenceLines'] {
    const start = Math.max(0, currentMonth - 5);
    const months = Array.from({ length: 6 }, (_, index) => start + index);
    const offsets: Record<'P15' | 'P50' | 'P85', number> = {
      P15: -0.8,
      P50: 0,
      P85: 0.8,
    };
    return (['P15', 'P50', 'P85'] as const).map((label) => ({
      label,
      points: months.map((month) => ({
        month,
        value: GrowthService.referenceValue(metric, month, offsets[label]),
      })),
    }));
  }

  private static referenceValue(
    metric: GrowthMetric,
    month: number,
    offset: number,
  ): number {
    if (metric === 'weightKg') {
      return Number((3.4 + month * 0.72 + offset).toFixed(2));
    }
    if (metric === 'heightCm') {
      return Number((50 + month * 2.55 + offset * 2).toFixed(1));
    }
    return Number((34 + month * 0.95 + offset * 1.2).toFixed(1));
  }

  private static readMetric(
    record: GrowthRecord,
    metric: GrowthMetric,
  ): number | null {
    if (metric === 'weightKg') {
      return GrowthService.toNumberOrNull(record.weightKg);
    }
    if (metric === 'heightCm') {
      return GrowthService.toNumberOrNull(record.heightCm);
    }
    return GrowthService.toNumberOrNull(record.headCircumCm);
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
    const prevNightStart = GrowthService.withHour(
      GrowthService.addDays(day, -1),
      20,
    );
    const prevNightEnd = GrowthService.withHour(day, 8);
    const currentNightStart = GrowthService.withHour(day, 20);
    const currentNightEnd = GrowthService.withHour(
      GrowthService.addDays(day, 1),
      8,
    );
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

  private static toNumberOrNull(value?: string | null): number | null {
    if (value === undefined || value === null) {
      return null;
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  private static parseDateTime(value: string, message: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BusinessException(400, message);
    }
    return date;
  }

  private static durationText(start: Date, end?: Date | null): string {
    if (!end) {
      return '';
    }
    return ` ${GrowthService.formatMinutes(
      Math.round((end.getTime() - start.getTime()) / 60_000),
    )}`;
  }

  private static formatMinutes(minutes: number): string {
    if (minutes < 60) {
      return `${minutes}分钟`;
    }
    return `${(minutes / 60).toFixed(1).replace(/\.0$/, '')}h`;
  }

  private static formatTime(date: Date): string {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  private static buildAgeLabel(
    birthDateYmd: string,
    daysSinceBirth: number,
  ): string {
    const birth = GrowthService.parseLocalYmd(birthDateYmd);
    const today = GrowthService.startOfLocalDay(new Date());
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

  private static monthAge(birthDateYmd: string): number {
    const birth = GrowthService.parseLocalYmd(birthDateYmd);
    const today = GrowthService.startOfLocalDay(new Date());
    let months =
      (today.getFullYear() - birth.getFullYear()) * 12 +
      today.getMonth() -
      birth.getMonth();
    if (today.getDate() < birth.getDate()) {
      months -= 1;
    }
    return Math.max(0, months);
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

  private static daysBetweenInclusive(start: Date, end: Date): Date[] {
    const days: Date[] = [];
    let cursor = GrowthService.startOfLocalDay(start);
    const limit = GrowthService.startOfLocalDay(end).getTime();
    while (cursor.getTime() <= limit) {
      days.push(cursor);
      cursor = GrowthService.addDays(cursor, 1);
    }
    return days;
  }

  private static addMonths(date: Date, months: number): Date {
    const next = new Date(date);
    next.setMonth(next.getMonth() + months);
    return next;
  }

  private static withHour(date: Date, hour: number): Date {
    const next = new Date(date);
    next.setHours(hour, 0, 0, 0);
    return next;
  }

  private static toYmd(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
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
