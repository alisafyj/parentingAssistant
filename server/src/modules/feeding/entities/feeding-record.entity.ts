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
import { FeedingRecordType } from '../enums/feeding-record-type.enum';

/**
 * 喂养记录
 *
 * 来源：mermaid `睡眠记录写入与今日聚合更新`（含喂养分支）。
 * 业务流：表单提交 → 入库 → 异步删今日汇总缓存 `baby:{bid}:feed_summary:{today}`。
 *
 * 数据约束：
 * - 喂养是高频写入，**不维护 updated_at**，仅保留 created_at（PRD 12.1）；
 * - 仅按 baby_id + start_time 建索引，便于今日聚合与时间轴查询。
 */
@Entity({ name: 'feeding_records' })
@Index('idx_feeding_baby_time', ['babyId', 'startTime'])
export class FeedingRecord {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 喂养类型 */
  @Column({
    type: 'enum',
    enum: FeedingRecordType,
    comment: '本次喂养类型',
  })
  type!: FeedingRecordType;

  /** 喂养开始时间（精确到秒，UTC 带时区） */
  @Column({
    name: 'start_time',
    type: 'timestamptz',
    comment: '喂养开始时间',
  })
  startTime!: Date;

  /**
   * 喂养结束时间。
   * 亲喂可能持续较久，瓶喂/辅食一般填同一时刻或留空。
   */
  @Column({
    name: 'end_time',
    type: 'timestamptz',
    nullable: true,
    comment: '喂养结束时间',
  })
  endTime?: Date | null;

  /**
   * 奶量（毫升）。
   * 仅对 BOTTLE_BREAST / FORMULA / WATER 等可量化类型有意义；
   * 亲喂时通常留空，用 start/end 推断。
   */
  @Column({
    type: 'int',
    nullable: true,
    comment: '奶量/水量（毫升）',
  })
  amount?: number | null;

  /**
   * 辅食/其他细节（JSONB）。
   * 例：{ "foods": [{ "name": "南瓜泥", "grams": 30 }], "reaction": "无" }
   */
  @Column({
    name: 'food_detail',
    type: 'jsonb',
    nullable: true,
    comment: '辅食/液体细节',
  })
  foodDetail?: Record<string, unknown> | null;

  /** 备注 */
  @Column({ type: 'text', nullable: true, comment: '备注' })
  note?: string | null;

  /** 创建时间（写入时刻） */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '创建时间',
  })
  createdAt!: Date;

  /** 所属宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.feedingRecords, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;
}
