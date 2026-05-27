import { IsOptional, IsString, MaxLength } from 'class-validator';

/** POST /nutrition/solid-food/plans/:id/photo 表单字段 note */
export class MealPlanPhotoDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}
