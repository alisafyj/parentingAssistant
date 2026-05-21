import { IsDateString, IsOptional, IsUUID } from 'class-validator';

/** GET /education/my-plan 查询参数 */
export class MyPlanQueryDto {
  @IsOptional()
  @IsUUID()
  babyId?: string;

  /** 查询日期 YYYY-MM-DD，默认今天 */
  @IsOptional()
  @IsDateString()
  date?: string;
}
