import { IsOptional, IsUUID } from 'class-validator';

/** POST /nutrition/solid-food/weekly-plan/generate 请求体 */
export class GenerateSolidFoodPlanDto {
  /** 不传时使用当前用户默认宝宝 */
  @IsOptional()
  @IsUUID()
  babyId?: string;
}
