import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { SolidFoodWeeklyPlanQueryDto } from './solid-food-weekly-plan-query.dto';

/** 排敏记录列表筛选 */
export enum SolidFoodTrialFilter {
  ALL = 'all',
  SAFE = 'safe',
  ABNORMAL = 'abnormal',
  PAUSED = 'paused',
}

/** GET /nutrition/solid-food/trial-records 查询参数 */
export class SolidFoodTrialRecordsQueryDto extends SolidFoodWeeklyPlanQueryDto {
  @IsOptional()
  @IsEnum(SolidFoodTrialFilter)
  filter?: SolidFoodTrialFilter = SolidFoodTrialFilter.ALL;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number = 20;
}
