import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Baby } from '../../baby/entities/baby.entity';
import { User } from '../../user/entities/user.entity';
import { AiSessionStatus } from '../enums/ai-session-status.enum';
import { AiMessage } from './ai-message.entity';

/**
 * AI 会话实体。
 *
 * 来源：PRD 6.2 对话管理、`AI助手会话与安全围栏流程`。
 * 会话按用户和宝宝隔离，避免多宝宝家庭上下文串线。
 */
@Entity({ name: 'ai_sessions' })
@Index('idx_ai_sessions_user_updated', ['userId', 'updatedAt'])
@Index('idx_ai_sessions_baby_updated', ['babyId', 'updatedAt'])
export class AiSession extends BaseEntity {
  /** 会话所属用户 */
  @Column({ name: 'user_id', type: 'uuid', comment: '用户 user.id' })
  userId!: string;

  /** 会话上下文关联的宝宝 */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 会话标题，默认由首条用户问题生成 */
  @Column({ type: 'varchar', length: 80, comment: '会话标题' })
  title!: string;

  /** 会话状态 */
  @Column({
    type: 'enum',
    enum: AiSessionStatus,
    default: AiSessionStatus.ACTIVE,
    comment: '会话状态',
  })
  status!: AiSessionStatus;

  /** 最近消息时间，用于历史列表排序和 24 小时上下文断开 */
  @Column({
    name: 'last_message_at',
    type: 'timestamptz',
    nullable: true,
    comment: '最近消息时间',
  })
  lastMessageAt?: Date | null;

  /** 上下文过期时间，超过后不再携带旧消息给 AI */
  @Column({
    name: 'context_expired_at',
    type: 'timestamptz',
    nullable: true,
    comment: '上下文过期时间',
  })
  contextExpiredAt?: Date | null;

  /** 会话所属用户 */
  @ManyToOne(() => User, (user) => user.aiSessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** 会话关联宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.aiSessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 会话内消息 */
  @OneToMany(() => AiMessage, (message) => message.session)
  messages?: AiMessage[];
}
