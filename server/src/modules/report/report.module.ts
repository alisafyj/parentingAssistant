import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { Baby } from '../baby/entities/baby.entity';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { GameLog } from '../education/entities/game-log.entity';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { GrowthRecord } from '../growth/entities/growth-record.entity';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { BabyDataAggregationService } from './baby-data-aggregation.service';
import { ReportRecord } from './entities/report-record.entity';
import {
  REPORT_WEEKLY_QUEUE,
  ReportWeeklyProcessor,
  ReportWeeklyScheduler,
} from './report-weekly.processor';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';

@Module({
  imports: [
    BabyModule,
    BullModule.registerQueue({ name: REPORT_WEEKLY_QUEUE }),
    TypeOrmModule.forFeature([
      ReportRecord,
      Baby,
      FeedingRecord,
      SleepRecord,
      GrowthRecord,
      BabyMilestone,
      MilestoneEvent,
      GameLog,
    ]),
  ],
  controllers: [ReportController],
  providers: [
    ReportService,
    BabyDataAggregationService,
    ReportWeeklyScheduler,
    ReportWeeklyProcessor,
  ],
  exports: [ReportService, BabyDataAggregationService],
})
export class ReportModule {}
