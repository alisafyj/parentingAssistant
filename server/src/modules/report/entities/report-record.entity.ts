/**
 * 成长报告记录（周报 / 年报快照）
 */
import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { ReportStatus } from '../enums/report-status.enum';
import { ReportType } from '../enums/report-type.enum';

@Entity({ name: 'report_records' })
@Unique('uq_report_baby_type_period', ['babyId', 'reportType', 'periodStart', 'periodEnd'])
@Index('idx_report_baby_created', ['babyId', 'createdAt'])
export class ReportRecord extends BaseEntity {
  @Column({ name: 'baby_id', type: 'uuid' })
  babyId!: string;

  @Column({ name: 'report_type', type: 'enum', enum: ReportType })
  reportType!: ReportType;

  @Column({ name: 'week_number', type: 'int', nullable: true })
  weekNumber?: number | null;

  @Column({ name: 'period_start', type: 'date' })
  periodStart!: string;

  @Column({ name: 'period_end', type: 'date' })
  periodEnd!: string;

  @Column({ type: 'varchar', length: 128 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  summary?: string | null;

  @Column({ type: 'jsonb' })
  snapshot!: Record<string, unknown>;

  @Column({ type: 'enum', enum: ReportStatus, default: ReportStatus.READY })
  status!: ReportStatus;
}
