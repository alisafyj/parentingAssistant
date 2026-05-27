import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SolidFoodReaction } from '../enums/solid-food-reaction.enum';

/** POST /nutrition/solid-food/plans/:id/eat 请求体 */
export class EatMealPlanDto {
  @IsOptional()
  @IsEnum(SolidFoodReaction)
  reaction?: SolidFoodReaction = SolidFoodReaction.NONE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(300)
  grams?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  spoons?: number;

  @IsOptional()
  @IsISO8601()
  eatenAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reactionNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  /** 先拍照后打卡时传入已有 photoUrl */
  @IsOptional()
  @IsString()
  @MaxLength(512)
  photoUrl?: string;
}
