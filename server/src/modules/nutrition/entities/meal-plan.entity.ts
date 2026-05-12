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
import { MealType } from '../enums/meal-type.enum';

/**
 * 辅食/餐次计划
 *
 * 来源：mermaid `实体关系图` MEAL_PLAN 段。
 *      P1 范围中的「辅食排敏计划」也会落到此表。
 *
 * 与 FeedingRecord 的区别：
 * - MealPlan 是**未来计划**（plan_date 在今天或之后），表达「打算给吃什么」；
 * - FeedingRecord 是**已发生记录**，表达「实际吃了什么」。
 */
@Entity({ name: 'meal_plans' })
@Index('idx_meal_plans_baby_date', ['babyId', 'planDate'])
export class MealPlan {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 计划日期 */
  @Column({
    name: 'plan_date',
    type: 'date',
    comment: '计划日期',
  })
  planDate!: string;

  /** 餐次类型 */
  @Column({
    name: 'meal_type',
    type: 'enum',
    enum: MealType,
    comment: '餐次类型',
  })
  mealType!: MealType;

  /** 食物名称 */
  @Column({
    name: 'food_name',
    type: 'varchar',
    length: 128,
    comment: '食物名称',
  })
  foodName!: string;

  /**
   * 食材清单（JSONB）。
   * 例：[{ "name": "南瓜", "grams": 30 }, { "name": "婴儿米粉", "grams": 10 }]
   */
  @Column({
    type: 'jsonb',
    nullable: true,
    comment: '食材清单',
  })
  ingredients?: Array<Record<string, unknown>> | null;

  /** 份量（克），用于排敏期分量控制 */
  @Column({
    type: 'int',
    nullable: true,
    comment: '总份量（克）',
  })
  amount?: number | null;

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
  @ManyToOne(() => Baby, (baby) => baby.mealPlans, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;
}
