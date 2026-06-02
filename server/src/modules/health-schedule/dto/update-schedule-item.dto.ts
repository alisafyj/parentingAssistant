import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { HealthScheduleItemStatus } from '../enums/health-schedule-item-status.enum';

export class UpdateScheduleItemDto {
  @IsOptional()
  @IsEnum(HealthScheduleItemStatus)
  status?: HealthScheduleItemStatus;

  @IsOptional()
  @IsDateString()
  plannedDate?: string;

  @IsOptional()
  @IsDateString()
  actualDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  skipReason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
