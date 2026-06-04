import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsObject, IsOptional } from 'class-validator';

function preserveRawValue({ obj, key }: { obj: Record<string, unknown>; key: string }) {
  return obj[key];
}

export class UpdateReminderPreferenceDto {
  @IsOptional()
  @Transform(preserveRawValue)
  @IsBoolean()
  vaccineEnabled?: boolean;

  @IsOptional()
  @Transform(preserveRawValue)
  @IsBoolean()
  checkupEnabled?: boolean;

  @IsOptional()
  @Transform(preserveRawValue)
  @IsBoolean()
  dailySummaryEnabled?: boolean;

  @IsOptional()
  @IsIn([0, 1])
  advanceDays?: number;

  /** 前端 requestSubscribeMessage 返回的 tmplId -> accept/reject */
  @IsOptional()
  @IsObject()
  subscriptionState?: Record<string, string>;
}
