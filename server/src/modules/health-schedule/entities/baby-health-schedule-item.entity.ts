/**
 * 宝宝疫苗/儿保日程实例
 */
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { HealthScheduleItemSource } from '../enums/health-schedule-item-source.enum';
import { HealthScheduleItemStatus } from '../enums/health-schedule-item-status.enum';
import { HealthScheduleType } from '../enums/health-schedule-type.enum';
import { HealthScheduleDefinition } from './health-schedule-definition.entity';

@Entity({ name: 'baby_health_schedule_items' })
@Index('idx_baby_health_item_baby_date', ['babyId', 'plannedDate'])
@Index('idx_baby_health_item_baby_status', ['babyId', 'status'])
export class BabyHealthScheduleItem extends BaseEntity {
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 ID' })
  babyId!: string;

  @Column({
    name: 'definition_id',
    type: 'uuid',
    nullable: true,
    comment: '标准库定义 ID',
  })
  definitionId?: string | null;

  @ManyToOne(() => HealthScheduleDefinition, { nullable: true })
  @JoinColumn({ name: 'definition_id' })
  definition?: HealthScheduleDefinition | null;

  @Column({
    name: 'schedule_type',
    type: 'enum',
    enum: HealthScheduleType,
    comment: '疫苗或儿保',
  })
  scheduleType!: HealthScheduleType;

  @Column({ type: 'varchar', length: 128, comment: '展示标题' })
  title!: string;

  @Column({
    name: 'dose_label',
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: '剂次',
  })
  doseLabel?: string | null;

  @Column({
    name: 'planned_date',
    type: 'date',
    comment: '计划日期',
  })
  plannedDate!: string;

  @Column({
    name: 'actual_date',
    type: 'date',
    nullable: true,
    comment: '实际完成日期',
  })
  actualDate?: string | null;

  @Column({
    type: 'enum',
    enum: HealthScheduleItemStatus,
    default: HealthScheduleItemStatus.PENDING,
    comment: '状态',
  })
  status!: HealthScheduleItemStatus;

  @Column({
    type: 'enum',
    enum: HealthScheduleItemSource,
    default: HealthScheduleItemSource.GENERATED,
    comment: '来源',
  })
  source!: HealthScheduleItemSource;

  @Column({
    name: 'postpone_count',
    type: 'int',
    default: 0,
    comment: '推迟次数',
  })
  postponeCount!: number;

  @Column({
    name: 'skip_reason',
    type: 'text',
    nullable: true,
    comment: '跳过原因',
  })
  skipReason?: string | null;

  @Column({ type: 'text', nullable: true, comment: '备注' })
  note?: string | null;

  @Column({
    name: 'completed_by',
    type: 'uuid',
    nullable: true,
    comment: '操作人',
  })
  completedBy?: string | null;
}
