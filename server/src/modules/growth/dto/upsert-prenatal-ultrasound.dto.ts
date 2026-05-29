import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** 新增或按检查日覆盖孕期 B 超记录 */
export class UpsertPrenatalUltrasoundDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  examDate!: string;

  @Type(() => Number)
  @IsInt()
  @Min(4)
  @Max(42)
  pregnancyWeek!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(6)
  pregnancyDay?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(10)
  @Max(150)
  bpdMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(30)
  @Max(500)
  acMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(5)
  @Max(120)
  flMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(50)
  @Max(450)
  hcMm?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
