import { Transform } from 'class-transformer';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class AchieveMilestoneDto {
  /** 达成日期，默认由服务端取今天 */
  @IsOptional()
  @IsDateString()
  achievedDate?: string;

  /** 家长备注，例如当时的表现 */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}
