import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { Game } from '../education/entities/game.entity';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import { Plan } from '../education/entities/plan.entity';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [
    BabyModule,
    TypeOrmModule.forFeature([
      MilestoneEvent,
      BabyMilestone,
      Game,
      Plan,
      FeedingRecord,
      SleepRecord,
    ]),
  ],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
