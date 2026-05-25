import { IsBooleanString, IsEnum, IsOptional } from 'class-validator';
import { GameModule } from '../../education/enums/game-module.enum';

export class MilestoneTreeQueryDto {
  /** 可选能力筛选 */
  @IsOptional()
  @IsEnum(GameModule)
  abilityType?: GameModule;

  /** 是否包含未来节点，默认 true */
  @IsOptional()
  @IsBooleanString()
  includeFuture?: string;
}
