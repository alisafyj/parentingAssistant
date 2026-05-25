/**
 * 聚合宝宝在指定日期区间内的成长数据，供周报与导出复用。
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository } from 'typeorm';
import { Baby } from '../baby/entities/baby.entity';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { GameLog } from '../education/entities/game-log.entity';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { FeedingRecordType } from '../feeding/enums/feeding-record-type.enum';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { GrowthRecord } from '../growth/entities/growth-record.entity';

export interface BabyPeriodSnapshot {
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
  };
  period: { start: string; end: string };
  feeding: {
    totalCount: number;
    totalAmountMl: number;
    breastCount: number;
    formulaCount: number;
    solidCount: number;
  };
  sleep: {
    totalMinutes: number;
    recordCount: number;
    napCount: number;
  };
  growth: {
    recordCount: number;
    latestWeightKg: number | null;
    latestHeightCm: number | null;
  };
  milestones: Array<{
    code: string;
    title: string;
    achievedDate: string;
  }>;
  earlyEducation: {
    interactionCount: number;
  };
}

@Injectable()
export class BabyDataAggregationService {
  constructor(
    @InjectRepository(FeedingRecord)
    private readonly feedingRepo: Repository<FeedingRecord>,
    @InjectRepository(SleepRecord)
    private readonly sleepRepo: Repository<SleepRecord>,
    @InjectRepository(GrowthRecord)
    private readonly growthRepo: Repository<GrowthRecord>,
    @InjectRepository(BabyMilestone)
    private readonly milestoneRepo: Repository<BabyMilestone>,
    @InjectRepository(MilestoneEvent)
    private readonly milestoneEventRepo: Repository<MilestoneEvent>,
    @InjectRepository(GameLog)
    private readonly gameLogRepo: Repository<GameLog>,
  ) {}

  async aggregate(
    baby: Baby,
    periodStart: string,
    periodEnd: string,
  ): Promise<BabyPeriodSnapshot> {
    const startAt = new Date(`${periodStart}T00:00:00`);
    const endAt = new Date(`${periodEnd}T23:59:59.999`);

    const [feedings, sleeps, growths, milestones, gameLogs] = await Promise.all([
      this.feedingRepo.find({
        where: {
          babyId: baby.id,
          startTime: Between(startAt, endAt),
        },
      }),
      this.sleepRepo.find({
        where: {
          babyId: baby.id,
          startTime: Between(startAt, endAt),
        },
      }),
      this.growthRepo.find({
        where: {
          babyId: baby.id,
          recordDate: Between(periodStart, periodEnd),
        },
        order: { recordDate: 'DESC' },
      }),
      this.milestoneRepo.find({
        where: {
          babyId: baby.id,
          achievedDate: Between(periodStart, periodEnd),
        },
        order: { achievedDate: 'ASC' },
      }),
      this.gameLogRepo.find({
        where: {
          babyId: baby.id,
          interactedAt: Between(startAt, endAt),
        },
      }),
    ]);

    const eventIds = milestones.map((m) => m.milestoneEventId);
    const events =
      eventIds.length > 0
        ? await this.milestoneEventRepo.find({ where: { id: In(eventIds) } })
        : [];
    const eventMap = new Map(events.map((e) => [e.id, e]));

    let totalAmountMl = 0;
    let breastCount = 0;
    let formulaCount = 0;
    let solidCount = 0;
    for (const f of feedings) {
      if (f.type === FeedingRecordType.BREAST) {
        breastCount += 1;
      } else if (
        f.type === FeedingRecordType.FORMULA ||
        f.type === FeedingRecordType.BOTTLE_BREAST
      ) {
        formulaCount += 1;
      } else if (f.type === FeedingRecordType.SOLID) {
        solidCount += 1;
      }
      if (f.amount) {
        totalAmountMl += f.amount;
      }
    }

    let totalSleepMin = 0;
    let napCount = 0;
    for (const s of sleeps) {
      if (s.durationMin) {
        totalSleepMin += s.durationMin;
        if (s.durationMin <= 180) {
          napCount += 1;
        }
      }
    }

    const latestGrowth = growths[0];
    const toNum = (v?: string | null): number | null =>
      v === null || v === undefined ? null : Number(v);

    return {
      baby: {
        id: baby.id,
        name: baby.name,
        gender: baby.gender,
      },
      period: { start: periodStart, end: periodEnd },
      feeding: {
        totalCount: feedings.length,
        totalAmountMl,
        breastCount,
        formulaCount,
        solidCount,
      },
      sleep: {
        totalMinutes: totalSleepMin,
        recordCount: sleeps.length,
        napCount,
      },
      growth: {
        recordCount: growths.length,
        latestWeightKg: toNum(latestGrowth?.weightKg),
        latestHeightCm: toNum(latestGrowth?.heightCm),
      },
      milestones: milestones.map((m) => {
        const event = eventMap.get(m.milestoneEventId);
        return {
          code: event?.milestoneCode ?? '',
          title: event?.title ?? '里程碑',
          achievedDate: m.achievedDate,
        };
      }),
      earlyEducation: {
        interactionCount: gameLogs.length,
      },
    };
  }
}
