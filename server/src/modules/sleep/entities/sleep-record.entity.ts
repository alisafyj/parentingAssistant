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
import { SleepQuality } from '../enums/sleep-quality.enum';

/**
 * 睡眠记录
 *
 * 来源：mermaid `睡眠记录写入与今日聚合更新`。
 * 业务流：填写起止时间与质量 → 入库 → 异步删今日睡眠汇总缓存。
 *
 * 字段说明：
 * - duration_min 由后端在写入时根据 start/end 计算并固化，
 *   避免每次聚合都做时间差运算；
 * - 若 end_time 为空则代表「正在睡」，由前端定时刷新或后端补全。
 */
@Entity({ name: 'sleep_records' })
@Index('idx_sleep_baby_time', ['babyId', 'startTime'])
export class SleepRecord {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 入睡时间 */
  @Column({
    name: 'start_time',
    type: 'timestamptz',
    comment: '入睡时间',
  })
  startTime!: Date;

  /**
   * 醒来时间。
   * 为空表示「正在睡」，前端展示进行时态。
   */
  @Column({
    name: 'end_time',
    type: 'timestamptz',
    nullable: true,
    comment: '醒来时间',
  })
  endTime?: Date | null;

  /**
   * 睡眠时长（分钟），由后端在写入/结束时计算。
   * 与 start/end 是冗余字段，便于今日聚合不再做时间运算。
   */
  @Column({
    name: 'duration_min',
    type: 'int',
    nullable: true,
    comment: '睡眠时长（分钟）',
  })
  durationMin?: number | null;

  /** 睡眠质量（主观分级） */
  @Column({
    type: 'enum',
    enum: SleepQuality,
    nullable: true,
    comment: '睡眠质量',
  })
  quality?: SleepQuality | null;

  /** 备注 */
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
  @ManyToOne(() => Baby, (baby) => baby.sleepRecords, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;
}
