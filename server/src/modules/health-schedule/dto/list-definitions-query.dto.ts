import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { HealthScheduleType } from '../enums/health-schedule-type.enum';
import { VaccineClass } from '../enums/vaccine-class.enum';

export class ListDefinitionsQueryDto {
  @IsOptional()
  @IsEnum(HealthScheduleType)
  scheduleType?: HealthScheduleType;

  @IsOptional()
  @IsEnum(VaccineClass)
  vaccineClass?: VaccineClass;

  /** 用于标记该宝宝是否已有同定义的非 skipped 条目 */
  @IsOptional()
  @IsUUID('4')
  forBabyId?: string;
}
