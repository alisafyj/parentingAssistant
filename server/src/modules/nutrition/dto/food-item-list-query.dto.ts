import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { FoodCategory } from '../enums/food-category.enum';

/** GET /nutrition/solid-food/foods 查询参数 */
export class FoodItemListQueryDto {
  /** 传入 babyId 时会结合宝宝月龄返回更贴合的食物库 */
  @IsOptional()
  @IsUUID()
  babyId?: string;

  @IsOptional()
  @IsEnum(FoodCategory)
  category?: FoodCategory;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ageMonth?: number;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  pageSize = 30;
}
