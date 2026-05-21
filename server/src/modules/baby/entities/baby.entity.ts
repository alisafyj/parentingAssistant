import {
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { User } from '../../user/entities/user.entity';
import { BabyMember } from './baby-member.entity';
import { FeedingRecord } from '../../feeding/entities/feeding-record.entity';
import { SleepRecord } from '../../sleep/entities/sleep-record.entity';
import { GrowthRecord } from '../../growth/entities/growth-record.entity';
import { Plan } from '../../education/entities/plan.entity';
import { BabyMilestone } from '../../education/entities/baby-milestone.entity';
import { GameLog } from '../../education/entities/game-log.entity';
import { MealPlan } from '../../nutrition/entities/meal-plan.entity';
import { Invitation } from '../../invitation/entities/invitation.entity';
import { AiSession } from '../../ai/entities/ai-session.entity';
import { FeedingType } from '../enums/feeding-type.enum';
import { Gender } from '../enums/gender.enum';

/**
 * 宝宝档案实体
 *
 * 来源：
 * - mermaid `用户微信登录与宝宝创建流程`：登录后引导建立 baby；
 * - mermaid `实体关系图` BABY 段；
 * - PRD 2.2 宝宝档案 / 3 预产期模式。
 *
 * 关键设计：
 * - birth_date / expected_date 二选一，进入「预产期模式」时只有 expected_date；
 *   切换为已出生后，会回填 birth_date（PRD 10.6 周龄归属由后端重算）。
 * - 删除走软删除，避免误删导致大量记录孤儿。
 */
@Entity({ name: 'babies' })
@Index('idx_babies_creator', ['creator'])
export class Baby extends BaseEntity {
  /** 宝宝小名（PRD 2.2.2，最长 32 字符） */
  @Column({ type: 'varchar', length: 32, comment: '宝宝小名' })
  name!: string;

  /**
   * 实际出生日期。
   * - 已出生模式必填；预产期模式为空；
   * - 仅存日期不存时间（PRD 12.1）。
   */
  @Column({
    name: 'birth_date',
    type: 'date',
    nullable: true,
    comment: '出生日期',
  })
  birthDate?: string | null;

  /**
   * 预产期。
   * 预产期模式下必填；切换为「已出生」后保留作为历史参考，不参与周龄计算。
   */
  @Column({
    name: 'expected_date',
    type: 'date',
    nullable: true,
    comment: '预产期',
  })
  expectedDate?: string | null;

  /** 性别（男 / 女 / 暂不透露） */
  @Column({
    type: 'enum',
    enum: Gender,
    default: Gender.UNDISCLOSED,
    comment: '宝宝性别',
  })
  gender!: Gender;

  /** 主喂养方式（PRD 2.2.3，选填） */
  @Column({
    name: 'feeding_type',
    type: 'enum',
    enum: FeedingType,
    nullable: true,
    comment: '主喂养方式',
  })
  feedingType?: FeedingType | null;

  /** 过敏史等长文本说明 */
  @Column({
    name: 'allergy_info',
    type: 'text',
    nullable: true,
    comment: '过敏史描述',
  })
  allergyInfo?: string | null;

  /** 宝宝头像（可选） */
  @Column({
    name: 'avatar_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '宝宝头像',
  })
  avatarUrl?: string | null;

  /** 创建该宝宝档案的用户 ID（即默认 Owner） */
  @Column({ name: 'created_by', type: 'uuid', comment: '创建者 user.id' })
  createdBy!: string;

  /** 创建者（Owner） */
  @ManyToOne(() => User, (user) => user.createdBabies, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'created_by' })
  creator?: User;

  /** 软删除时间，支持档案彻底删除 */
  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'timestamptz',
    nullable: true,
    comment: '软删除时间',
  })
  deletedAt?: Date | null;

  /** 宝宝的家庭成员列表 */
  @OneToMany(() => BabyMember, (member) => member.baby, { cascade: true })
  members?: BabyMember[];

  /** 喂养记录 */
  @OneToMany(() => FeedingRecord, (record) => record.baby)
  feedingRecords?: FeedingRecord[];

  /** 睡眠记录 */
  @OneToMany(() => SleepRecord, (record) => record.baby)
  sleepRecords?: SleepRecord[];

  /** 生长记录 */
  @OneToMany(() => GrowthRecord, (record) => record.baby)
  growthRecords?: GrowthRecord[];

  /** 早教/亲子计划 */
  @OneToMany(() => Plan, (plan) => plan.baby)
  plans?: Plan[];

  /** 早教游戏互动记录 */
  @OneToMany(() => GameLog, (log) => log.baby)
  gameLogs?: GameLog[];

  /** 宝宝已达成的里程碑记录 */
  @OneToMany(() => BabyMilestone, (milestone) => milestone.baby)
  milestones?: BabyMilestone[];

  /** 辅食/餐次计划 */
  @OneToMany(() => MealPlan, (plan) => plan.baby)
  mealPlans?: MealPlan[];

  /** 该宝宝相关的邀请 */
  @OneToMany(() => Invitation, (invitation) => invitation.baby)
  invitations?: Invitation[];

  /** 该宝宝相关的 AI 问答会话 */
  @OneToMany(() => AiSession, (session) => session.baby)
  aiSessions?: AiSession[];
}
