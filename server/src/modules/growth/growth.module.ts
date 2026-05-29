import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { PrenatalModule } from '../prenatal/prenatal.module';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { GrowthRecord } from './entities/growth-record.entity';
import { PrenatalUltrasoundRecord } from './entities/prenatal-ultrasound-record.entity';
import { GrowthController } from './growth.controller';
import { GrowthService } from './growth.service';
import { PrenatalUltrasoundService } from './prenatal-ultrasound.service';
import { MilestoneEventsSeedService } from './milestone-events.seed';
import { MilestoneService } from './milestone.service';

@Module({
  imports: [
    BabyModule,
    PrenatalModule,
    TypeOrmModule.forFeature([
      FeedingRecord,
      SleepRecord,
      GrowthRecord,
      PrenatalUltrasoundRecord,
      MilestoneEvent,
      BabyMilestone,
    ]),
  ],
  controllers: [GrowthController],
  providers: [
    GrowthService,
    PrenatalUltrasoundService,
    MilestoneService,
    MilestoneEventsSeedService,
  ],
  exports: [MilestoneService],
})
export class GrowthModule {}
