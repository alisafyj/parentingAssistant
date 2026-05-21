import { IsOptional, IsUUID } from 'class-validator';

/**
 * 新建 AI 会话入参。
 */
export class CreateAiSessionDto {
  /** 不传时使用当前用户的默认宝宝 */
  @IsOptional()
  @IsUUID()
  babyId?: string;
}
