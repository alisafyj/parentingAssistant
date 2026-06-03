import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * 发送 AI 消息入参。
 */
export class SendAiMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content!: string;

  /** 绑定照护专题时，回答须基于该专题内容 */
  @IsOptional()
  @IsString()
  @MaxLength(128)
  careTopicCode?: string;
}
