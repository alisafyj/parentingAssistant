import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { ContentReviewStatus } from '../../../common/enums/content-review-status.enum';
import { AllergenLevel } from '../enums/allergen-level.enum';
import { FoodCategory } from '../enums/food-category.enum';
import { FoodItemStatus } from '../enums/food-item-status.enum';
import { FoodStage } from '../enums/food-stage.enum';
import { MealPlan } from './meal-plan.entity';

/**
 * 辅食食物库。
 *
 * 来源：mermaid `辅食计划生成与打卡流程` 与 `实体关系图` FOOD_ITEM。
 * 这是运营内容表，P1-A 先用种子数据保证本周计划可用。
 */
@Entity({ name: 'food_items' })
@Index('uq_food_items_code', ['code'], { unique: true, where: '"code" IS NOT NULL' })
@Index('uq_food_items_name', ['name'], { unique: true })
@Index('idx_food_items_age_status', ['minAgeMonth', 'maxAgeMonth', 'status'])
@Index('idx_food_items_category', ['category'])
export class FoodItem extends BaseEntity {
  /** 稳定唯一编码，内容包导入 upsert 主键 */
  @Column({
    type: 'varchar',
    length: 128,
    nullable: true,
    comment: '内容编码',
  })
  code?: string | null;

  /** 食材名称 */
  @Column({ type: 'varchar', length: 64, comment: '食材名称' })
  name!: string;

  /** 食材分类 */
  @Column({
    type: 'enum',
    enum: FoodCategory,
    comment: '食材分类',
  })
  category!: FoodCategory;

  /** 适用最小月龄（含） */
  @Column({
    name: 'min_age_month',
    type: 'int',
    comment: '适用最小月龄',
  })
  minAgeMonth!: number;

  /** 适用最大月龄（含），为空表示 1 岁内均可继续复习 */
  @Column({
    name: 'max_age_month',
    type: 'int',
    nullable: true,
    comment: '适用最大月龄',
  })
  maxAgeMonth?: number | null;

  /** 食材处理阶段 */
  @Column({
    type: 'enum',
    enum: FoodStage,
    default: FoodStage.PUREE,
    comment: '食材阶段',
  })
  stage!: FoodStage;

  /** 常见过敏风险等级 */
  @Column({
    name: 'allergen_level',
    type: 'enum',
    enum: AllergenLevel,
    default: AllergenLevel.LOW,
    comment: '过敏风险等级',
  })
  allergenLevel!: AllergenLevel;

  /** 食材图片 URL，可为空，前端会展示默认插画 */
  @Column({
    name: 'image_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '食材图片',
  })
  imageUrl?: string | null;

  /** 初次添加建议，用于计划卡和食物库提示 */
  @Column({
    name: 'intro_tip',
    type: 'text',
    nullable: true,
    comment: '初次添加建议',
  })
  introTip?: string | null;

  /** 营养说明（科普口径，非医疗诊断） */
  @Column({
    name: 'nutrition_note',
    type: 'text',
    nullable: true,
    comment: '营养说明',
  })
  nutritionNote?: string | null;

  /** 处理方式 */
  @Column({
    name: 'prepare_method',
    type: 'text',
    nullable: true,
    comment: '处理方式',
  })
  prepareMethod?: string | null;

  /** 首次建议量 */
  @Column({
    name: 'first_try_amount',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '首次建议量',
  })
  firstTryAmount?: string | null;

  /** 暂缓添加条件 */
  @Column({
    name: 'avoid_when',
    type: 'jsonb',
    nullable: true,
    comment: '暂缓添加条件',
  })
  avoidWhen?: string[] | null;

  /** 安全提示 */
  @Column({
    name: 'safety_tips',
    type: 'jsonb',
    nullable: true,
    comment: '安全提示',
  })
  safetyTips?: string[] | null;

  /** 来源名称 */
  @Column({
    name: 'source_name',
    type: 'varchar',
    length: 256,
    nullable: true,
    comment: '来源名称',
  })
  sourceName?: string | null;

  /** 来源链接 */
  @Column({
    name: 'source_url',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '来源链接',
  })
  sourceUrl?: string | null;

  /** 内容审核状态 */
  @Column({
    name: 'review_status',
    type: 'enum',
    enum: ContentReviewStatus,
    default: ContentReviewStatus.APPROVED,
    comment: '审核状态',
  })
  reviewStatus!: ContentReviewStatus;

  /** 内容版本标识 */
  @Column({
    name: 'content_version',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '内容版本',
  })
  contentVersion?: string | null;

  /** 上下架状态 */
  @Column({
    type: 'enum',
    enum: FoodItemStatus,
    default: FoodItemStatus.DRAFT,
    comment: '上下架状态',
  })
  status!: FoodItemStatus;

  /** 展示/推荐排序 */
  @Column({
    name: 'sort_order',
    type: 'int',
    default: 0,
    comment: '排序值',
  })
  sortOrder!: number;

  /** 引用了该食材的辅食计划 */
  @OneToMany(() => MealPlan, (plan) => plan.foodItem)
  mealPlans?: MealPlan[];
}
