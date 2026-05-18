import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FeedingRecordType } from '../../feeding/enums/feeding-record-type.enum';

export class CreateFeedingRecordDto {
  /** 喂养类型：母乳 / 配方奶 / 辅食等 */
  @IsEnum(FeedingRecordType)
  type!: FeedingRecordType;

  /** 开始时间，前端离线队列回放时传原始记录时间 */
  @IsDateString()
  startTime!: string;

  /** 结束时间，亲喂计时可传；瓶喂/辅食可不传 */
  @IsOptional()
  @IsDateString()
  endTime?: string;

  /** 奶量/水量，单位 ml */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2000)
  amount?: number;

  /** 辅食细节，如食物名、勺数、克数、反应等 */
  @IsOptional()
  @IsObject()
  foodDetail?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
