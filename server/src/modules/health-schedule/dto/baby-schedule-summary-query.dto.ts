/**
 * 宝宝健康日程汇总查询
 */
import { IsUUID } from 'class-validator';

export class BabyScheduleSummaryQueryDto {
  @IsUUID('4')
  babyId: string;
}
