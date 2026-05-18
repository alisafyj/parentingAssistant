import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { SleepQuality } from '../../sleep/enums/sleep-quality.enum';

export class CreateSleepRecordDto {
  /** 入睡时间，开始计时和补录历史均使用此字段 */
  @IsDateString()
  startTime!: string;

  /** 醒来时间；为空表示正在睡 */
  @IsOptional()
  @IsDateString()
  endTime?: string;

  @IsOptional()
  @IsEnum(SleepQuality)
  quality?: SleepQuality;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
