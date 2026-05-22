import { AiStructuredAnswer } from './five-part-answer.interface';

/** DeepSeek Chat API 消息结构。 */
export interface DeepSeekChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** DeepSeek Provider 的抽象返回，方便单测中 mock 外部服务。 */
export interface DeepSeekCompletionResult {
  answer: AiStructuredAnswer;
  rawContent: string;
  model?: string;
}
