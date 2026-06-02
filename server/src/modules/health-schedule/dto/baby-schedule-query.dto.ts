import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { HealthScheduleItemStatus } from '../enums/health-schedule-item-status.enum';
import { HealthScheduleType } from '../enums/health-schedule-type.enum';

export class BabyScheduleQueryDto {
  @IsUUID('4')
  babyId!: string;

  @IsOptional()
  @IsEnum(HealthScheduleType)
  scheduleType?: HealthScheduleType;

  @IsOptional()
  @IsEnum(HealthScheduleItemStatus)
  status?: HealthScheduleItemStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3650)
  fromDayOffset?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3650)
  toDayOffset?: number;
}
