import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';

/**
 * Access Token 强制撤销记录（登出 / 安全事件）
 *
 * 与 Redis Bloom 配合：
 * - Bloom：按小时分桶的「可能存在」集合，极省内存；无假阴性（已加入必命中）；
 * - 本表：权威真相；Bloom 命中或 Bloom 不可用时均回表确认，消除 Bloom 假阳性。
 *
 * 生命周期：`expires_at` 与 JWT access `exp` 对齐；过期行可定时任务清理以控表大小。
 */
@Entity({ name: 'access_token_revocations' })
@Index('uq_access_token_revocations_jti', ['jti'], { unique: true })
@Index('idx_access_token_revocations_expires', ['expiresAt'])
export class AccessTokenRevocation {
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** JWT jti（access token 唯一标识） */
  @Column({ type: 'varchar', length: 64, comment: 'JWT jti' })
  jti!: string;

  /** 归属用户，便于审计与按用户批量撤销 */
  @Column({ name: 'user_id', type: 'uuid', comment: '用户 user.id' })
  userId!: string;

  /** Access token 自然过期时刻（与 JWT exp 一致） */
  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    comment: 'access token 过期时间',
  })
  expiresAt!: Date;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '撤销记录创建时间',
  })
  createdAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;
}
