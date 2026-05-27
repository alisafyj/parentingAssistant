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
import { FeedingRecord } from '../../feeding/entities/feeding-record.entity';
import { User } from '../../user/entities/user.entity';
import { MealType } from '../enums/meal-type.enum';
import { MealPlanSource } from '../enums/meal-plan-source.enum';
import { MealPlanStatus } from '../enums/meal-plan-status.enum';
import { SolidFoodReaction } from '../enums/solid-food-reaction.enum';
import { FoodItem } from './food-item.entity';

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
@Index('idx_meal_plans_baby_status', ['babyId', 'status'])
@Index('idx_meal_plans_food_item', ['foodItemId'])
export class MealPlan {
  /** 主键 UUID */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 推荐来源食物库 ID，手动录入可为空 */
  @Column({
    name: 'food_item_id',
    type: 'uuid',
    nullable: true,
    comment: '食物库 food_items.id',
  })
  foodItemId?: string | null;

  /** 打卡后生成的喂养记录 ID */
  @Column({
    name: 'feeding_record_id',
    type: 'uuid',
    nullable: true,
    comment: '关联 feeding_records.id',
  })
  feedingRecordId?: string | null;

  /** 创建者用户 ID，兼容历史数据允许为空 */
  @Column({
    name: 'created_by',
    type: 'uuid',
    nullable: true,
    comment: '创建者 user.id',
  })
  createdBy?: string | null;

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

  /** 计划状态 */
  @Column({
    type: 'enum',
    enum: MealPlanStatus,
    default: MealPlanStatus.PLANNED,
    comment: '计划状态',
  })
  status!: MealPlanStatus;

  /** 计划来源 */
  @Column({
    type: 'enum',
    enum: MealPlanSource,
    default: MealPlanSource.GENERATED,
    comment: '计划来源',
  })
  source!: MealPlanSource;

  /** 是否为本次排敏周期的新食物首日 */
  @Column({
    name: 'is_new_food',
    type: 'boolean',
    default: false,
    comment: '是否新食物首日',
  })
  isNewFood!: boolean;

  /** 家长记录的宝宝反应 */
  @Column({
    type: 'enum',
    enum: SolidFoodReaction,
    nullable: true,
    comment: '宝宝反应',
  })
  reaction?: SolidFoodReaction | null;

  /** 反应备注 */
  @Column({
    name: 'reaction_note',
    type: 'text',
    nullable: true,
    comment: '反应备注',
  })
  reactionNote?: string | null;

  /** 实际进食时间 */
  @Column({
    name: 'eaten_at',
    type: 'timestamptz',
    nullable: true,
    comment: '实际进食时间',
  })
  eatenAt?: Date | null;

  /** 备注 */
  @Column({ type: 'text', nullable: true, comment: '备注' })
  note?: string | null;

  /** 互动照片 CDN URL */
  @Column({
    name: 'photo_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '互动照片',
  })
  photoUrl?: string | null;

  /** 照片备注 */
  @Column({
    name: 'photo_note',
    type: 'text',
    nullable: true,
    comment: '照片备注',
  })
  photoNote?: string | null;

  /** 照片上传时间 */
  @Column({
    name: 'photo_taken_at',
    type: 'timestamptz',
    nullable: true,
    comment: '照片上传时间',
  })
  photoTakenAt?: Date | null;

  /** 创建时间 */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '创建时间',
  })
  createdAt!: Date;

  /** 更新时间 */
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    comment: '更新时间',
  })
  updatedAt!: Date;

  /** 所属宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.mealPlans, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 引用食物库 */
  @ManyToOne(() => FoodItem, (foodItem) => foodItem.mealPlans, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'food_item_id' })
  foodItem?: FoodItem | null;

  /** 打卡生成的喂养记录 */
  @ManyToOne(() => FeedingRecord, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'feeding_record_id' })
  feedingRecord?: FeedingRecord | null;

  /** 创建者 */
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator?: User | null;
}
