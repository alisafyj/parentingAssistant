import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Baby } from '../../baby/entities/baby.entity';
import { User } from '../../user/entities/user.entity';
import { InvitationStatus } from '../enums/invitation-status.enum';

/**
 * 邀请家人加入宝宝
 *
 * 来源：mermaid `邀请其他家人关联宝宝`。
 * 业务流：
 * 1. Owner 发起邀请 → 生成 code 写入本表 + Redis（`invite:code:{code}`）；
 * 2. 被邀请人输入 code → Redis 命中后查 DB → 校验未过期、未被使用；
 * 3. 校验通过 → 写入 baby_member → 邀请状态置 ACCEPTED。
 *
 * 关键约束：
 * - code 唯一；
 * - invitee_phone 选填（如不指定，则任何人凭 code 都能加入）；
 *   建议在业务层对手机号加密/哈希存储，PRD 12.5 已说明。
 */
@Entity({ name: 'invitations' })
@Index('uq_invitations_code', ['code'], { unique: true })
@Index('idx_invitations_baby', ['babyId'])
@Index('idx_invitations_inviter', ['inviterId'])
export class Invitation {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 邀请涉及的宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 邀请人用户 ID */
  @Column({ name: 'inviter_id', type: 'uuid', comment: '邀请人 user.id' })
  inviterId!: string;

  /**
   * 被邀请人手机号（可空）。
   * 若填，业务层应做加密/哈希；该字段仅用于「指定家人」场景。
   */
  @Column({
    name: 'invitee_phone',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '被邀请人手机号（加密存储）',
  })
  inviteePhone?: string | null;

  /** 邀请码（短码或 token，全局唯一） */
  @Column({
    type: 'varchar',
    length: 64,
    comment: '邀请码',
  })
  code!: string;

  /** 邀请状态 */
  @Column({
    type: 'enum',
    enum: InvitationStatus,
    default: InvitationStatus.PENDING,
    comment: '邀请状态',
  })
  status!: InvitationStatus;

  /** 过期时间 */
  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    comment: '过期时间',
  })
  expiresAt!: Date;

  /** 创建时间 */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '创建时间',
  })
  createdAt!: Date;

  /** 关联宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.invitations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 邀请人 */
  @ManyToOne(() => User, (user) => user.sentInvitations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'inviter_id' })
  inviter?: User;
}
