import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Baby } from '../../baby/entities/baby.entity';
import { User } from '../../user/entities/user.entity';
import { Game } from './game.entity';
import { GameModule } from '../enums/game-module.enum';
import { GameLog } from './game-log.entity';
import { PlanStatus } from '../enums/plan-status.enum';
import { PlanType } from '../enums/plan-type.enum';

/**
 * 育儿/早教计划
 *
 * 来源：
 * - mermaid `早教本周计划生成与进度更新`：「批量插入 plan 表，plan_type=1, scheduled_date=本周」；
 * - mermaid `首页数据加载流程`：今日计划聚合；
 * - mermaid `实体关系图` PLAN 段。
 *
 * 双引用：
 * - baby_id 必填（一条计划必属于某个宝宝）；
 * - creator_id 必填（系统自动生成时为 Owner，自定义时为本次创建用户）；
 * - game_id 可空（自定义计划不一定关联游戏内容库）。
 *
 * 周归属（PRD 10.6 / 12.2）：
 * - 显式保存 weekNumber，避免每次查询都重算；
 * - 同时保留 scheduled_date 用于日维度筛选。
 */
@Entity({ name: 'plans' })
@Index('idx_plans_baby_date', ['babyId', 'scheduledDate'])
@Index('idx_plans_baby_week', ['babyId', 'weekNumber'])
@Index('idx_plans_baby_status', ['babyId', 'status'])
@Index('idx_plans_creator', ['creatorId'])
export class Plan {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 创建者用户 ID（系统生成时为 Owner） */
  @Column({ name: 'creator_id', type: 'uuid', comment: '创建者 user.id' })
  creatorId!: string;

  /** 引用的游戏内容 ID（自定义计划可空） */
  @Column({
    name: 'game_id',
    type: 'uuid',
    nullable: true,
    comment: '引用的 game.id',
  })
  gameId?: string | null;

  /** 所属能力模块（与 Game.module 对齐） */
  @Column({
    type: 'enum',
    enum: GameModule,
    nullable: true,
    comment: '所属能力模块',
  })
  module?: GameModule | null;

  /** 计划类型（周计划 / 日计划 / 自定义） */
  @Column({
    name: 'plan_type',
    type: 'enum',
    enum: PlanType,
    default: PlanType.WEEKLY,
    comment: '计划类型',
  })
  planType!: PlanType;

  /** 计划状态（planned / joined / interacted / skipped） */
  @Column({
    type: 'enum',
    enum: PlanStatus,
    default: PlanStatus.PLANNED,
    comment: '计划状态',
  })
  status!: PlanStatus;

  /** 计划标题 */
  @Column({ type: 'varchar', length: 128, comment: '计划标题' })
  title!: string;

  /** 计划描述 */
  @Column({ type: 'text', nullable: true, comment: '计划描述' })
  description?: string | null;

  /** 计划日期（用于日维度筛选） */
  @Column({
    name: 'scheduled_date',
    type: 'date',
    comment: '计划日期',
  })
  scheduledDate!: string;

  /** 计划时间（可选；仅对日计划/提醒有意义） */
  @Column({
    name: 'scheduled_time',
    type: 'time',
    nullable: true,
    comment: '计划时间',
  })
  scheduledTime?: string | null;

  /**
   * 计划归属的宝宝周龄（PRD 10.6 / 12.2）。
   * 由后端在写入时计算，前端不得直接修改。
   */
  @Column({
    name: 'week_number',
    type: 'int',
    nullable: true,
    comment: '所属周龄',
  })
  weekNumber?: number | null;

  /**
   * 是否已完成。
   *
   * @deprecated 早教 P0 起以 status=interacted 表示已互动；保留本字段兼容既有查询，
   * 后续迁移稳定后可移除。
   */
  @Column({
    name: 'is_completed',
    type: 'boolean',
    default: false,
    comment: '是否已完成',
  })
  isCompleted!: boolean;

  /** 完成时间（首次置为 true 时由服务端填入） */
  @Column({
    name: 'completed_at',
    type: 'timestamptz',
    nullable: true,
    comment: '完成时间',
  })
  completedAt?: Date | null;

  /** 完成时表情反馈（P0：表情 + 备注） */
  @Column({
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: '完成时表情反馈',
  })
  emotion?: string | null;

  /** 完成时备注（家长记录的「宝宝反应」） */
  @Column({ type: 'text', nullable: true, comment: '完成备注' })
  note?: string | null;

  /** 排序（同一日/周内的展示顺序） */
  @Column({
    name: 'sort_order',
    type: 'int',
    default: 0,
    comment: '排序值，越小越靠前',
  })
  sortOrder!: number;

  /** 创建时间 */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '创建时间',
  })
  createdAt!: Date;

  /** 所属宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.plans, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 创建者 */
  @ManyToOne(() => User, (user) => user.createdPlans, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'creator_id' })
  creator?: User;

  /** 引用的游戏 */
  @ManyToOne(() => Game, (game) => game.plans, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'game_id' })
  game?: Game | null;

  /** 该计划对应的互动记录 */
  @OneToMany(() => GameLog, (log) => log.plan)
  logs?: GameLog[];
}
