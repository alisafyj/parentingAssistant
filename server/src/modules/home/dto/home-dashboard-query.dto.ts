import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class HomeDashboardQueryDto {
  /** 不传时使用当前用户第一个宝宝 */
  @IsOptional()
  @IsUUID('4')
  babyId?: string;

  /** 不传时使用宝宝当前周龄 */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  weekNumber?: number;
}
