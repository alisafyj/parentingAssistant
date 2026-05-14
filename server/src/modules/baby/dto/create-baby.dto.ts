import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { FeedingType } from '../enums/feeding-type.enum';
import { Gender } from '../enums/gender.enum';
import { BabyProfileMode } from '../enums/baby-profile-mode.enum';

/** 单笔宝宝小名（多胞胎每项一条） */
export class CreateBabyNicknameDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  name!: string;
}

/** 创建档案（支持同一次提交多个宝宝共享日期/性别/选填字段） */
export class CreateBabyDto {
  @IsEnum(BabyProfileMode)
  mode!: BabyProfileMode;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => CreateBabyNicknameDto)
  babies!: CreateBabyNicknameDto[];

  /** 已出生：YYYY-MM-DD；由服务层在必填时校验 */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'birthDate 须为 YYYY-MM-DD' })
  birthDate?: string;

  /** 预产期：YYYY-MM-DD；由服务层在必填时校验 */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'expectedDate 须为 YYYY-MM-DD',
  })
  expectedDate?: string;

  @IsEnum(Gender)
  gender!: Gender;

  /** 第二步选填，整批宝宝共用同一值（PRD 2.2.3） */
  @IsOptional()
  @IsEnum(FeedingType)
  feedingType?: FeedingType;

  /** 第二步选填，最多 100 字（对齐前端设计稿） */
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  allergyInfo?: string;
}
