import { IsOptional, IsUUID } from 'class-validator';

export class GrowthDashboardQueryDto {
  /** 不传时使用当前用户第一个宝宝 */
  @IsOptional()
  @IsUUID('4')
  babyId?: string;
}
