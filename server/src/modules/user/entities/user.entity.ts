import { Column, DeleteDateColumn, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { BabyMember } from '../../baby/entities/baby-member.entity';
import { Baby } from '../../baby/entities/baby.entity';
import { Invitation } from '../../invitation/entities/invitation.entity';
import { Plan } from '../../education/entities/plan.entity';
import { BabyMilestone } from '../../education/entities/baby-milestone.entity';
import { GameLog } from '../../education/entities/game-log.entity';
import { AiSession } from '../../ai/entities/ai-session.entity';

/**
 * 用户实体
 *
 * 来源：
 * - mermaid `用户微信登录与宝宝创建流程`：通过 openid/unionid 关联用户；
 * - mermaid `实体关系图` USER 段；
 * - PRD 2.1 微信一键登录。
 *
 * 数据安全：
 * - openid 是登录唯一锚点，必须唯一；
 * - 软删除支持「我的-账户-注销」流程（PRD 11.2 / 12.5）。
 */
@Entity({ name: 'users' })
export class User extends BaseEntity {
  /** 微信小程序 openid（同一小程序内唯一） */
  @Index('uq_users_openid', { unique: true })
  @Column({ type: 'varchar', length: 64, comment: '微信 openid' })
  openid!: string;

  /** 微信开放平台 unionid（同主体应用打通时存在） */
  @Index('idx_users_unionid')
  @Column({
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '微信 unionid',
  })
  unionid?: string | null;

  /** 用户昵称（来自微信资料或自定义） */
  @Column({
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '用户昵称',
  })
  nickname?: string | null;

  /** 用户头像 URL（OSS/COS 链接或微信头像） */
  @Column({
    name: 'avatar_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '头像地址',
  })
  avatarUrl?: string | null;

  /**
   * 手机号密文（AES-256-GCM）。
   * 仅在拿到微信 encryptedData 解密后由服务端再次加密入库；
   * 任何日志、异常、API 输出**均不得**包含明文手机号（PRD 12.5）。
   */
  @Column({
    name: 'phone_encrypted',
    type: 'varchar',
    length: 512,
    nullable: true,
    select: false,
    comment: '手机号密文（AES-256-GCM）',
  })
  phoneEncrypted?: string | null;

  /**
   * 手机号哈希（SHA-256 + 全局 pepper）。
   * 仅用于唯一性检索/去重，不可反推。
   */
  @Index('idx_users_phone_hash')
  @Column({
    name: 'phone_hash',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '手机号哈希（SHA-256）',
  })
  phoneHash?: string | null;

  /** 最近一次登录时间 */
  @Column({
    name: 'last_login_at',
    type: 'timestamptz',
    nullable: true,
    comment: '最近登录时间',
  })
  lastLoginAt?: Date | null;

  /**
   * 软删除时间。
   * 注销操作先打 deletedAt，再由后台任务进行物理清理（PRD 12.5）。
   */
  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'timestamptz',
    nullable: true,
    comment: '软删除时间',
  })
  deletedAt?: Date | null;

  /** 用户参与的所有宝宝成员关系 */
  @OneToMany(() => BabyMember, (member) => member.user)
  memberships?: BabyMember[];

  /** 该用户创建的宝宝档案（即作为 Owner 的宝宝） */
  @OneToMany(() => Baby, (baby) => baby.creator)
  createdBabies?: Baby[];

  /** 该用户发出的邀请记录 */
  @OneToMany(() => Invitation, (invitation) => invitation.inviter)
  sentInvitations?: Invitation[];

  /** 该用户创建的早教/亲子计划 */
  @OneToMany(() => Plan, (plan) => plan.creator)
  createdPlans?: Plan[];

  /** 该用户记录的早教互动 */
  @OneToMany(() => GameLog, (log) => log.user)
  gameLogs?: GameLog[];

  /** 该用户记录的宝宝里程碑 */
  @OneToMany(() => BabyMilestone, (milestone) => milestone.recorder)
  recordedMilestones?: BabyMilestone[];

  /** 该用户发起的 AI 问答会话 */
  @OneToMany(() => AiSession, (session) => session.user)
  aiSessions?: AiSession[];
}
