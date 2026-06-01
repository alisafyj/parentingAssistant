import { AiMessageRole } from '../enums/ai-message-role.enum';
import { AiSafetyFlag } from '../enums/ai-safety-flag.enum';
import { AiStructuredAnswer } from './five-part-answer.interface';

/** AI 消息前端视图。 */
export interface AiMessageView {
  id: string;
  role: AiMessageRole;
  content: string;
  structuredContent?: AiStructuredAnswer | Record<string, unknown> | null;
  safetyFlag: AiSafetyFlag;
  createdAt: Date;
}

export interface AiSessionListItem {
  id: string;
  title: string;
  summary: string;
  /** ISO 8601，便于前端与 iOS 小程序解析 */
  updatedAt: string;
}

export interface AiSessionListView {
  items: AiSessionListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface AiSessionDetailView {
  id: string;
  title: string;
  babyId: string;
  messages: AiMessageView[];
}
