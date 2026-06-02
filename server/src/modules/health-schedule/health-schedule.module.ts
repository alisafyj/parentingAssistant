/**
 * 疫苗与儿保健康日程模块
 */
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Baby } from '../baby/entities/baby.entity';
import { BabyModule } from '../baby/baby.module';
import { ReminderPreference } from '../reminder/entities/reminder-preference.entity';
import { BabyHealthPlanPreference } from './entities/baby-health-plan-preference.entity';
import { BabyHealthScheduleItem } from './entities/baby-health-schedule-item.entity';
import { HealthScheduleDefinition } from './entities/health-schedule-definition.entity';
import { HealthScheduleController } from './health-schedule.controller';
import { HealthScheduleDefinitionsSeedService } from './health-schedule-definitions.seed';
import { HealthScheduleService } from './health-schedule.service';

@Module({
  imports: [
    forwardRef(() => BabyModule),
    TypeOrmModule.forFeature([
      HealthScheduleDefinition,
      BabyHealthScheduleItem,
      BabyHealthPlanPreference,
      ReminderPreference,
      Baby,
    ]),
  ],
  controllers: [HealthScheduleController],
  providers: [HealthScheduleService, HealthScheduleDefinitionsSeedService],
  exports: [HealthScheduleService],
})
export class HealthScheduleModule {}
