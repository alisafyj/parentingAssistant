/**
 * 早教游戏互动记录
 *
 * 来源：PRD 7.7「互动记录」、实体关系图中 PLAN/GAME 与宝宝的关联扩展。
 *
 * 用户点击「我们玩过啦」后写入本表，并同步更新 plan.status=interacted。
 * 一条计划可有多条历史互动（如重复玩），但 P0 通常一条计划对应最近一次记录。
 */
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
import { Game } from './game.entity';
import { Plan } from './plan.entity';

@Entity({ name: 'game_logs' })
@Index('idx_game_logs_baby_time', ['babyId', 'interactedAt'])
@Index('idx_game_logs_plan', ['planId'])
@Index('idx_game_logs_game', ['gameId'])
export class GameLog {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 记录者用户 ID */
  @Column({ name: 'user_id', type: 'uuid', comment: '记录者 user.id' })
  userId!: string;

  /** 关联计划项 ID */
  @Column({ name: 'plan_id', type: 'uuid', comment: '计划 plan.id' })
  planId!: string;

  /** 关联游戏内容 ID（冗余便于按游戏统计） */
  @Column({ name: 'game_id', type: 'uuid', comment: '游戏 game.id' })
  gameId!: string;

  /** 互动发生时间 */
  @Column({
    name: 'interacted_at',
    type: 'timestamptz',
    comment: '互动时间',
  })
  interactedAt!: Date;

  /** 家长情绪反馈（表情 key 或文案） */
  @Column({
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: '情绪反馈',
  })
  emotion?: string | null;

  /** 互动照片 URL（单张；多图可后续扩展为 jsonb） */
  @Column({
    name: 'photo_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '互动照片',
  })
  photoUrl?: string | null;

  /** 家长备注 */
  @Column({ type: 'text', nullable: true, comment: '备注' })
  note?: string | null;

  /** 创建时间 */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '创建时间',
  })
  createdAt!: Date;

  /** 所属宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.gameLogs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 记录者 */
  @ManyToOne(() => User, (user) => user.gameLogs, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** 关联计划 */
  @ManyToOne(() => Plan, (plan) => plan.logs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'plan_id' })
  plan?: Plan;

  /** 关联游戏 */
  @ManyToOne(() => Game, (game) => game.logs, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'game_id' })
  game?: Game;
}
