/**
 * 孕期 B 超记录（预产期模式胎儿估重）
 */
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
import { Baby } from '../../baby/entities/baby.entity';
import { User } from '../../user/entities/user.entity';

@Entity({ name: 'prenatal_ultrasound_records' })
@Index('uq_prenatal_us_baby_exam', ['babyId', 'examDate'], { unique: true })
export class PrenatalUltrasoundRecord {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'baby_id', type: 'uuid' })
  babyId!: string;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy?: string | null;

  @Column({ name: 'exam_date', type: 'date' })
  examDate!: string;

  @Column({ name: 'pregnancy_week', type: 'smallint' })
  pregnancyWeek!: number;

  @Column({ name: 'pregnancy_day', type: 'smallint', default: 0 })
  pregnancyDay!: number;

  @Column({
    name: 'bpd_mm',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  bpdMm?: string | null;

  @Column({
    name: 'ac_mm',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  acMm?: string | null;

  @Column({
    name: 'fl_mm',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  flMm?: string | null;

  @Column({
    name: 'hc_mm',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  hcMm?: string | null;

  @Column({ name: 'efw_grams', type: 'int', nullable: true })
  efwGrams?: number | null;

  @Column({ name: 'efw_percentile', type: 'smallint', nullable: true })
  efwPercentile?: number | null;

  @Column({ name: 'bpd_percentile', type: 'smallint', nullable: true })
  bpdPercentile?: number | null;

  @Column({ name: 'ac_percentile', type: 'smallint', nullable: true })
  acPercentile?: number | null;

  @Column({ name: 'fl_percentile', type: 'smallint', nullable: true })
  flPercentile?: number | null;

  @Column({ name: 'hc_percentile', type: 'smallint', nullable: true })
  hcPercentile?: number | null;

  @Column({ name: 'formula_code', type: 'varchar', length: 32, nullable: true })
  formulaCode?: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  note?: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Baby, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator?: User;
}
