import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateGrowthRecordDto {
  /** 测量日期，纯日期不含时间 */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  recordDate!: string;

  /** 体重 kg */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.5)
  @Max(50)
  weightKg?: number;

  /** 身长 cm */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(20)
  @Max(150)
  heightCm?: number;

  /** 头围 cm */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(20)
  @Max(80)
  headCircumCm?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
