import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { GameModule } from '../enums/game-module.enum';

/** GET /education/games 查询参数 */
export class GameListQueryDto {
  /** 登录用户传入 babyId 时可返回书签态；游客忽略该字段 */
  @IsOptional()
  @IsUUID()
  babyId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minAgeMonth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxAgeMonth?: number;

  @IsOptional()
  @IsEnum(GameModule)
  module?: GameModule;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number = 20;
}
