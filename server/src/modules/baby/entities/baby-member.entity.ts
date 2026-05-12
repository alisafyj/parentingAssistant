import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Baby } from './baby.entity';
import { User } from '../../user/entities/user.entity';
import { BabyMemberRole } from '../enums/baby-member-role.enum';

/**
 * 宝宝 - 成员关联表
 *
 * 来源：
 * - mermaid `邀请其他家人关联宝宝`：邀请成功后新增 baby_member；
 * - mermaid `用户微信登录与宝宝创建流程`：创建宝宝后写入「角色=owner」记录。
 *
 * 这是一张**带额外列**的多对多关联表（role + permissions + joined_at），
 * 因此不能直接用 @ManyToMany + @JoinTable，而是独立实体并双侧 OneToMany。
 *
 * 唯一约束：同一个 (baby_id, user_id) 仅能存在一条记录，避免重复加入。
 */
@Entity({ name: 'baby_members' })
@Index('uq_baby_members_baby_user', ['babyId', 'userId'], { unique: true })
@Index('idx_baby_members_user', ['userId'])
export class BabyMember {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 用户 ID */
  @Column({ name: 'user_id', type: 'uuid', comment: '成员 user.id' })
  userId!: string;

  /** 在宝宝档案下的角色 */
  @Column({
    type: 'enum',
    enum: BabyMemberRole,
    default: BabyMemberRole.FAMILY,
    comment: '成员角色',
  })
  role!: BabyMemberRole;

  /**
   * 细粒度权限矩阵（JSONB）。
   * 例：{ "canRecord": true, "canInvite": false, "canExport": false }
   */
  @Column({
    type: 'jsonb',
    nullable: true,
    comment: '细粒度权限矩阵',
  })
  permissions?: Record<string, unknown> | null;

  /** 加入时间（接受邀请的时刻） */
  @CreateDateColumn({
    name: 'joined_at',
    type: 'timestamptz',
    comment: '加入时间',
  })
  joinedAt!: Date;

  /** 关系最近一次变更时间（如调整权限） */
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    comment: '更新时间',
  })
  updatedAt!: Date;

  /**
   * 关联宝宝。
   * 宝宝软删除时不级联删除关系，物理删除任务负责清理。
   */
  @ManyToOne(() => Baby, (baby) => baby.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 关联用户 */
  @ManyToOne(() => User, (user) => user.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;
}
