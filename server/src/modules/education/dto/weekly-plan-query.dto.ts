import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

/** GET /education/weekly-plan 查询参数 */
export class WeeklyPlanQueryDto {
  /** 不传则使用当前用户默认宝宝 */
  @IsOptional()
  @IsUUID()
  babyId?: string;

  /** 预产期模式：指定查看的孕周（1–40），不传则按预产期推算当前孕周 */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(40)
  pregnancyWeek?: number;
}
