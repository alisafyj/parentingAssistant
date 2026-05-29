/**
 * AI 预设问题列表查询参数。
 */
import { IsOptional, IsUUID } from 'class-validator';

export class PresetQuestionsQueryDto {
  @IsOptional()
  @IsUUID('4')
  babyId?: string;
}
