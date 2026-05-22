import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { AiMessageRole } from '../enums/ai-message-role.enum';
import { AiSafetyFlag } from '../enums/ai-safety-flag.enum';
import { AiStructuredAnswer } from '../interfaces/five-part-answer.interface';
import { AiSession } from './ai-session.entity';

/**
 * AI 消息实体。
 *
 * content 保存可读摘要，structuredContent 保存通用结构化回答或紧急响应元数据。
 */
@Entity({ name: 'ai_messages' })
@Index('idx_ai_messages_session_created', ['sessionId', 'createdAt'])
export class AiMessage extends BaseEntity {
  /** 所属会话 */
  @Column({ name: 'session_id', type: 'uuid', comment: 'AI 会话 id' })
  sessionId!: string;

  /** 消息角色 */
  @Column({
    type: 'enum',
    enum: AiMessageRole,
    comment: '消息角色',
  })
  role!: AiMessageRole;

  /** 文本内容或摘要 */
  @Column({ type: 'text', comment: '消息内容' })
  content!: string;

  /** 结构化分段回答、追问按钮、模型元数据等结构化内容 */
  @Column({
    name: 'structured_content',
    type: 'jsonb',
    nullable: true,
    comment: '结构化内容',
  })
  structuredContent?: AiStructuredAnswer | Record<string, unknown> | null;

  /** 安全标记 */
  @Column({
    name: 'safety_flag',
    type: 'enum',
    enum: AiSafetyFlag,
    default: AiSafetyFlag.NORMAL,
    comment: '安全标记',
  })
  safetyFlag!: AiSafetyFlag;

  /** 调用模型、命中词、token 等扩展元数据 */
  @Column({ type: 'jsonb', nullable: true, comment: '扩展元数据' })
  metadata?: Record<string, unknown> | null;

  /** 所属会话 */
  @ManyToOne(() => AiSession, (session) => session.messages, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'session_id' })
  session?: AiSession;
}
