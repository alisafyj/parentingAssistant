import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { HealthScheduleItemStatus } from '../enums/health-schedule-item-status.enum';
import { HealthScheduleType } from '../enums/health-schedule-type.enum';

export class CreateScheduleItemDto {
  @IsEnum(HealthScheduleType)
  scheduleType!: HealthScheduleType;

  @IsOptional()
  @IsUUID('4')
  definitionId?: string;

  @ValidateIf((dto: CreateScheduleItemDto) => !dto.definitionId)
  @IsString()
  @MaxLength(128)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  doseLabel?: string;

  @IsDateString()
  plannedDate!: string;

  @IsOptional()
  @IsEnum(HealthScheduleItemStatus)
  status?: HealthScheduleItemStatus;

  @ValidateIf(
    (dto: CreateScheduleItemDto) =>
      dto.status === HealthScheduleItemStatus.COMPLETED,
  )
  @IsDateString()
  actualDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
