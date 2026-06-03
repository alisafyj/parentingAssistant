import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { CareAudience } from '../care.types';

export class WeeklyPicksQueryDto {
  @IsEnum(['baby', 'maternal'])
  audience!: CareAudience;

  @IsOptional()
  @IsUUID()
  babyId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(52)
  weekNumber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(40)
  pregnancyWeek?: number;
}
