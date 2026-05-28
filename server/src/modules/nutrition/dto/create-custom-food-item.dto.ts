import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

/** POST /nutrition/solid-food/foods/custom 请求体：家长手动添加食物到库 */
export class CreateCustomFoodItemDto {
  @IsOptional()
  @IsUUID()
  babyId?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(64)
  name!: string;
}
