import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { HealthScheduleModule } from '../health-schedule/health-schedule.module';
import { ReminderPreference } from './entities/reminder-preference.entity';
import { ReminderPushLog } from './entities/reminder-push-log.entity';
import { ReminderController } from './reminder.controller';
import { ReminderService } from './reminder.service';

@Module({
  imports: [
    BabyModule,
    HealthScheduleModule,
    TypeOrmModule.forFeature([ReminderPreference, ReminderPushLog]),
  ],
  controllers: [ReminderController],
  providers: [ReminderService],
  exports: [ReminderService],
})
export class ReminderModule {}
