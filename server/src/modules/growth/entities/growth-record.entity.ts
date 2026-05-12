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

/**
 * 生长记录（体重 / 身高 / 头围）
 *
 * 来源：mermaid `生长记录写入与图表展示`。
 * 业务流：表单提交 → 入库（唯一约束 baby_id + record_date）
 *        → 删除生长图表缓存 `baby:{bid}:growth_chart`。
 *
 * 关键约束：
 * - (baby_id, record_date) 唯一：同一天只保留一条，重复提交按更新语义处理；
 * - 三个量值都允许独立留空（用户可能只测体重）。
 */
@Entity({ name: 'growth_records' })
@Index('uq_growth_baby_date', ['babyId', 'recordDate'], { unique: true })
export class GrowthRecord {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 测量日期（仅日期不含时间） */
  @Column({
    name: 'record_date',
    type: 'date',
    comment: '测量日期',
  })
  recordDate!: string;

  /**
   * 体重（kg），精度到 0.01 kg。
   * 数据库类型 decimal(5,2)：最大 999.99 kg，覆盖到成人。
   */
  @Column({
    name: 'weight_kg',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    comment: '体重（kg）',
  })
  weightKg?: string | null;

  /** 身高（cm），精度到 0.1 cm */
  @Column({
    name: 'height_cm',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    comment: '身高（cm）',
  })
  heightCm?: string | null;

  /** 头围（cm），精度到 0.1 cm */
  @Column({
    name: 'head_circum_cm',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    comment: '头围（cm）',
  })
  headCircumCm?: string | null;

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
  @ManyToOne(() => Baby, (baby) => baby.growthRecords, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;
}
