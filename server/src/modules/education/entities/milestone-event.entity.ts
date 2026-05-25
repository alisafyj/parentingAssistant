import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { GameModule } from '../enums/game-module.enum';
import { MilestoneEventStatus } from '../enums/milestone-event-status.enum';
import { BabyMilestone } from './baby-milestone.entity';

/**
 * 里程碑事件定义（运营内容库）。
 *
 * 来源：
 * - PRD 5.4.3～5.4.4 里程碑技能树；
 * - mermaid `实体关系图` MILESTONE_EVENT 段；
 * - mermaid `里程碑技能树点亮与首页联动流程`。
 *
 * 说明：
 * - 本表保存**通用里程碑定义**，不绑定具体宝宝；
 * - 宝宝是否达成由 BabyMilestone 持有；
 * - 首页里程碑卡片和成长页技能树必须读取同一份定义库。
 *
 * 索引：(ability_type, suggested_start_week, suggested_end_week)
 * 便于按当前周龄和能力分支拉取节点。
 */
@Entity({ name: 'milestone_events' })
@Index('idx_milestone_code', ['milestoneCode'], { unique: true })
@Index('idx_milestone_ability_week', [
  'abilityType',
  'suggestedStartWeek',
  'suggestedEndWeek',
])
@Index('idx_milestone_status', ['status'])
export class MilestoneEvent extends BaseEntity {
  /** 稳定业务编码，便于种子幂等和跨版本引用 */
  @Column({
    name: 'milestone_code',
    type: 'varchar',
    length: 96,
    unique: true,
    comment: '里程碑稳定业务编码',
  })
  milestoneCode!: string;

  /** 节点短标题，如「会抬头」 */
  @Column({
    type: 'varchar',
    length: 64,
    comment: '节点标题',
  })
  title!: string;

  /** 面向家长的说明文案 */
  @Column({ type: 'text', comment: '节点说明' })
  description!: string;

  /** 所属能力类型 */
  @Column({
    name: 'ability_type',
    type: 'enum',
    enum: GameModule,
    comment: '所属能力类型',
  })
  abilityType!: GameModule;

  /** 建议观察起始周（含） */
  @Column({
    name: 'suggested_start_week',
    type: 'int',
    comment: '建议观察起始周',
  })
  suggestedStartWeek!: number;

  /** 建议观察结束周（含） */
  @Column({
    name: 'suggested_end_week',
    type: 'int',
    comment: '建议观察结束周',
  })
  suggestedEndWeek!: number;

  /** 前端显示月龄标签，如「3月」 */
  @Column({
    name: 'age_month_label',
    type: 'varchar',
    length: 32,
    comment: '展示月龄标签',
  })
  ageMonthLabel!: string;

  /** 节点图标名或 emoji */
  @Column({
    type: 'varchar',
    length: 64,
    comment: '节点图标',
  })
  icon!: string;

  /**
   * 重要程度，1 = 一般，5 = 关键发育节点。
   * 大于等于 4 的里程碑会在首页突出展示。
   */
  @Column({
    type: 'int',
    default: 3,
    comment: '重要程度 1-5',
  })
  importance!: number;

  /** 分支内展示排序 */
  @Column({
    name: 'sort_order',
    type: 'int',
    default: 0,
    comment: '展示排序',
  })
  sortOrder!: number;

  /** 来源说明，供详情页/后台追溯 */
  @Column({
    name: 'source_note',
    type: 'text',
    nullable: true,
    comment: '来源说明',
  })
  sourceNote?: string | null;

  /** 内容状态 */
  @Column({
    type: 'enum',
    enum: MilestoneEventStatus,
    default: MilestoneEventStatus.DRAFT,
    comment: '里程碑定义状态',
  })
  status!: MilestoneEventStatus;

  /** 宝宝个人达成记录 */
  @OneToMany(() => BabyMilestone, (milestone) => milestone.milestoneEvent)
  babyMilestones?: BabyMilestone[];
}
