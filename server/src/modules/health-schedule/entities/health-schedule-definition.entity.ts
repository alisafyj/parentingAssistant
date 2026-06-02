/**
 * 疫苗/儿保标准库定义（种子数据导入）
 */
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { HealthScheduleDefinitionStatus } from '../enums/health-schedule-definition-status.enum';
import { HealthScheduleType } from '../enums/health-schedule-type.enum';
import { VaccineClass } from '../enums/vaccine-class.enum';

@Entity({ name: 'health_schedule_definitions' })
@Index('uq_health_schedule_def_code', ['code'], { unique: true })
export class HealthScheduleDefinition extends BaseEntity {
  @Column({ type: 'varchar', length: 64, comment: '稳定编码' })
  code!: string;

  @Column({
    name: 'schedule_type',
    type: 'enum',
    enum: HealthScheduleType,
    comment: '疫苗或儿保',
  })
  scheduleType!: HealthScheduleType;

  @Column({ type: 'varchar', length: 128, comment: '展示名称' })
  name!: string;

  @Column({
    name: 'dose_label',
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: '剂次标签',
  })
  doseLabel?: string | null;

  @Column({
    name: 'vaccine_class',
    type: 'enum',
    enum: VaccineClass,
    nullable: true,
    comment: '疫苗一类/二类',
  })
  vaccineClass?: VaccineClass | null;

  @Column({
    name: 'default_selected',
    type: 'boolean',
    default: true,
    comment: '新宝宝默认纳入',
  })
  defaultSelected!: boolean;

  @Column({
    name: 'recommended_day_offset',
    type: 'int',
    comment: '相对出生日推荐天数',
  })
  recommendedDayOffset!: number;

  @Column({
    name: 'min_day_offset',
    type: 'int',
    nullable: true,
    comment: '最早日龄',
  })
  minDayOffset?: number | null;

  @Column({
    name: 'max_day_offset',
    type: 'int',
    nullable: true,
    comment: '最晚建议日龄',
  })
  maxDayOffset?: number | null;

  @Column({
    name: 'depends_on_code',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '上一针定义编码',
  })
  dependsOnCode?: string | null;

  @Column({
    name: 'min_interval_days',
    type: 'int',
    nullable: true,
    comment: '与上一针最小间隔',
  })
  minIntervalDays?: number | null;

  @Column({ type: 'text', nullable: true, comment: '提示文案' })
  tips?: string | null;

  @Column({
    name: 'plan_group',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '互斥组',
  })
  planGroup?: string | null;

  @Column({
    name: 'plan_role',
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: 'national / replacement',
  })
  planRole?: string | null;

  @Column({
    name: 'is_recurring',
    type: 'boolean',
    default: false,
    comment: '是否周期性（如流感）',
  })
  isRecurring!: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0, comment: '排序' })
  sortOrder!: number;

  @Column({
    type: 'enum',
    enum: HealthScheduleDefinitionStatus,
    default: HealthScheduleDefinitionStatus.ACTIVE,
    comment: '状态',
  })
  status!: HealthScheduleDefinitionStatus;

  @Column({
    name: 'source_ref',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '权威来源标记',
  })
  sourceRef?: string | null;
}
