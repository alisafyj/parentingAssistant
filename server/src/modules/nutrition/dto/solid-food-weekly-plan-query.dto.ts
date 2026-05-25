import { IsOptional, IsUUID } from 'class-validator';

/** GET /nutrition/solid-food/weekly-plan 查询参数 */
export class SolidFoodWeeklyPlanQueryDto {
  /** 不传时使用当前用户默认宝宝 */
  @IsOptional()
  @IsUUID()
  babyId?: string;
}
