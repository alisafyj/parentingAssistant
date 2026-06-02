import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthScheduleModule } from '../health-schedule/health-schedule.module';
import { BabyMember } from './entities/baby-member.entity';
import { Baby } from './entities/baby.entity';
import { BabyController } from './baby.controller';
import { BabyService } from './baby.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Baby, BabyMember]),
    forwardRef(() => HealthScheduleModule),
  ],
  controllers: [BabyController],
  providers: [BabyService],
  exports: [BabyService],
})
export class BabyModule {}
