import { IsBoolean, IsIn, IsObject, IsOptional } from 'class-validator';

export class UpdateReminderPreferenceDto {
  @IsOptional()
  @IsBoolean()
  vaccineEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  checkupEnabled?: boolean;

  @IsOptional()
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
