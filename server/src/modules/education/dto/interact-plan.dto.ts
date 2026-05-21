import { IsOptional, IsString, MaxLength } from 'class-validator';

/** POST /education/plans/:id/interact 请求体 */
export class InteractPlanDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  emotion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
