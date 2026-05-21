import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * 发送 AI 消息入参。
 */
export class SendAiMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content!: string;
}
