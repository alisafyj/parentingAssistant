import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SolidFoodReaction } from '../enums/solid-food-reaction.enum';

/** POST /nutrition/solid-food/trial-records/log 请求体：食物库补录已尝试 */
export class LogRetroactiveTrialDto {
  @IsOptional()
  @IsUUID()
  babyId?: string;

  @IsUUID()
  foodItemId!: string;

  @IsISO8601()
  eatenAt!: string;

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
  @IsString()
  @MaxLength(300)
  reactionNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
