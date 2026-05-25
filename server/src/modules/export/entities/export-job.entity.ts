/**
 * 成长数据导出任务
 */
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { ExportFileFormat } from '../enums/export-file-format.enum';
import { ExportJobStatus } from '../enums/export-job-status.enum';
import { ExportRangeType } from '../enums/export-range-type.enum';

@Entity({ name: 'export_jobs' })
@Index('idx_export_jobs_user', ['userId', 'createdAt'])
export class ExportJob extends BaseEntity {
  @Column({ name: 'baby_id', type: 'uuid' })
  babyId!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'range_type', type: 'enum', enum: ExportRangeType })
  rangeType!: ExportRangeType;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate!: string;

  @Column({ name: 'file_format', type: 'enum', enum: ExportFileFormat })
  fileFormat!: ExportFileFormat;

  @Column({ type: 'enum', enum: ExportJobStatus, default: ExportJobStatus.PENDING })
  status!: ExportJobStatus;

  @Column({ name: 'file_path', type: 'varchar', length: 512, nullable: true })
  filePath?: string | null;

  @Column({ name: 'file_name', type: 'varchar', length: 256, nullable: true })
  fileName?: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage?: string | null;
}
