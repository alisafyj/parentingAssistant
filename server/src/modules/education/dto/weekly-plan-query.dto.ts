import { IsOptional, IsUUID } from 'class-validator';

/** GET /education/weekly-plan 查询参数 */
export class WeeklyPlanQueryDto {
  /** 不传则使用当前用户默认宝宝 */
  @IsOptional()
  @IsUUID()
  babyId?: string;
}
