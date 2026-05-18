import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { SleepRecord } from '../sleep/entities/sleep-record.entity';
import { GrowthRecord } from './entities/growth-record.entity';
import { GrowthController } from './growth.controller';
import { GrowthService } from './growth.service';

@Module({
  imports: [
    BabyModule,
    TypeOrmModule.forFeature([FeedingRecord, SleepRecord, GrowthRecord]),
  ],
  controllers: [GrowthController],
  providers: [GrowthService],
})
export class GrowthModule {}
