import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { Game } from '../education/entities/game.entity';
import { Plan } from '../education/entities/plan.entity';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { GrowthModule } from '../growth/growth.module';
import { HealthScheduleModule } from '../health-schedule/health-schedule.module';
import { CareModule } from '../care/care.module';
import { PrenatalModule } from '../prenatal/prenatal.module';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [
    BabyModule,
    HealthScheduleModule,
    CareModule,
    PrenatalModule,
    GrowthModule,
    TypeOrmModule.forFeature([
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
