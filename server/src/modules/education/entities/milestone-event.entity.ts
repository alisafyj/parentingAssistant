import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { GameModule } from '../enums/game-module.enum';
import { BabyMilestone } from './baby-milestone.entity';

/**
 * 里程碑事件定义（运营内容库）
 *
 * 来源：mermaid `实体关系图` MILESTONE_EVENT 段。
 *
 * 说明：
 * - 本表保存**通用里程碑定义**（如「3 月龄能抬头 90°」），不绑定具体宝宝；
 * - 宝宝是否达成由后续 BabyMilestone（P0 范围，本批不在 mermaid 中暂不实现）持有。
 *
 * 索引：(age_week, module) 便于按周龄+模块拉取相关里程碑。
 */
@Entity({ name: 'milestone_events' })
@Index('idx_milestone_age_module', ['ageWeek', 'module'])
@Index('idx_milestone_month_module', ['ageMonth', 'module'])
export class MilestoneEvent extends BaseEntity {
  /**
   * 适用周龄（出生后第 N 周达成）。
   * 与 ageMonth 二选一填充，分别面向「周龄」与「月龄」展示。
   */
  @Column({
    name: 'age_week',
    type: 'int',
    nullable: true,
    comment: '适用周龄',
  })
  ageWeek?: number | null;

  /** 适用月龄 */
  @Column({
    name: 'age_month',
    type: 'int',
    nullable: true,
    comment: '适用月龄',
  })
  ageMonth?: number | null;

  /** 所属能力模块 */
  @Column({
    type: 'enum',
    enum: GameModule,
    comment: '所属能力模块',
  })
  module!: GameModule;

  /** 里程碑文案 */
  @Column({ type: 'text', comment: '里程碑文案' })
  content!: string;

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

  /** 宝宝个人达成记录 */
  @OneToMany(() => BabyMilestone, (milestone) => milestone.milestoneEvent)
  babyMilestones?: BabyMilestone[];
}
