import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { FeedingType } from '../enums/feeding-type.enum';
import { Gender } from '../enums/gender.enum';

/**
 * 宝宝档案编辑入参。
 *
 * 用于「我的-宝宝档案编辑」；日期允许在已出生/预产期模式之间切换，
 * 服务层负责校验 birthDate 与 expectedDate 的互斥关系。
 */
export class UpdateBabyDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  name?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'birthDate 须为 YYYY-MM-DD' })
  birthDate?: string | null;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'expectedDate 须为 YYYY-MM-DD',
  })
  expectedDate?: string | null;

  @IsOptional()
  @IsEnum(FeedingType)
  feedingType?: FeedingType | null;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  allergyInfo?: string | null;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsUrl({ require_protocol: true }, { message: 'avatarUrl 须为有效 URL' })
  @MaxLength(512)
  avatarUrl?: string | null;
}
