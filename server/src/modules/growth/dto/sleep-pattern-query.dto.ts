import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class SleepPatternQueryDto {
  /** 相对当前周的偏移，0=本周，-1=上周 */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(-12)
  @Max(0)
  weekOffset?: number = 0;
}
