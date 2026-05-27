import { IsOptional, IsString, IsUUID, ValidateIf } from 'class-validator';
import { SolidFoodWeeklyPlanQueryDto } from './solid-food-weekly-plan-query.dto';

/** GET /nutrition/solid-food/trial-records/detail 查询参数 */
export class SolidFoodTrialDetailQueryDto extends SolidFoodWeeklyPlanQueryDto {
  @ValidateIf((dto: SolidFoodTrialDetailQueryDto) => !dto.foodItemId && !dto.foodName)
  @IsString()
  foodKey?: string;

  @ValidateIf((dto: SolidFoodTrialDetailQueryDto) => !dto.foodKey && !dto.foodName)
  @IsUUID()
  foodItemId?: string;

  @ValidateIf((dto: SolidFoodTrialDetailQueryDto) => !dto.foodKey && !dto.foodItemId)
  @IsString()
  foodName?: string;
}
