import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Baby } from '../../baby/entities/baby.entity';
import { User } from '../../user/entities/user.entity';
import { MilestoneEvent } from './milestone-event.entity';

/**
 * 宝宝里程碑达成记录
 *
 * 来源：
 * - PRD 4.2.3 首页「已发生」打卡；
 * - PRD 4.3 里程碑联动；
 * - mermaid `实体关系图` BABY_MILESTONE 段。
 *
 * 同一个宝宝对同一个通用里程碑仅记录一次，避免首页重复点击产生多条达成记录。
 */
@Entity({ name: 'baby_milestones' })
@Unique('uq_baby_milestones_baby_event', ['babyId', 'milestoneEventId'])
@Index('idx_baby_milestones_baby_week', ['babyId', 'weekNumber'])
export class BabyMilestone extends BaseEntity {
  /** 所属宝宝 ID */
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  /** 通用里程碑定义 ID */
  @Column({
    name: 'milestone_event_id',
    type: 'uuid',
    comment: '里程碑定义 milestone_events.id',
  })
  milestoneEventId!: string;

  /** 记录者用户 ID */
  @Column({ name: 'recorded_by', type: 'uuid', comment: '记录者 user.id' })
  recordedBy!: string;

  /** 达成时归属周龄，由服务端计算 */
  @Column({
    name: 'week_number',
    type: 'int',
    nullable: true,
    comment: '达成时宝宝周龄',
  })
  weekNumber?: number | null;

  /** 达成日期（仅日期） */
  @Column({
    name: 'achieved_date',
    type: 'date',
    comment: '达成日期',
  })
  achievedDate!: string;

  /** 家长备注 */
  @Column({ type: 'text', nullable: true, comment: '备注' })
  note?: string | null;

  /** 所属宝宝 */
  @ManyToOne(() => Baby, (baby) => baby.milestones, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'baby_id' })
  baby?: Baby;

  /** 通用里程碑定义 */
  @ManyToOne(() => MilestoneEvent, (event) => event.babyMilestones, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'milestone_event_id' })
  milestoneEvent?: MilestoneEvent;

  /** 记录者 */
  @ManyToOne(() => User, (user) => user.recordedMilestones, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'recorded_by' })
  recorder?: User;
}
