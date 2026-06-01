import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

/** 查询串中的 0 视为未传（常见于已出生周龄与预产期孕周混用） */
function emptyZeroPregnancyWeek(value: unknown): unknown {
  if (value === 0 || value === '0') {
    return undefined;
  }
  return value;
}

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

  /** 预产期模式：选中的孕周（1–40），不传时使用当前推算孕周 */
  @IsOptional()
  @Transform(({ value }) => emptyZeroPregnancyWeek(value))
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(40)
  pregnancyWeek?: number;
}
