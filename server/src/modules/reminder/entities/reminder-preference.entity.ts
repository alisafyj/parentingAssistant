/**
 * 用户-宝宝维度的提醒订阅偏好
 *
 * 来源：mermaid `提醒订阅与推送流程`、P1-C 需求确认稿。
 */
import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

@Entity({ name: 'reminder_preferences' })
@Unique('uq_reminder_pref_user_baby', ['userId', 'babyId'])
@Index('idx_reminder_pref_baby', ['babyId'])
export class ReminderPreference extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid', comment: '用户 user.id' })
  userId!: string;

  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 baby.id' })
  babyId!: string;

  @Column({
    name: 'vaccine_enabled',
    type: 'boolean',
    default: false,
    comment: '疫苗提醒开关',
  })
  vaccineEnabled!: boolean;

  @Column({
    name: 'checkup_enabled',
    type: 'boolean',
    default: false,
    comment: '儿保提醒开关',
  })
  checkupEnabled!: boolean;

  @Column({
    name: 'daily_summary_enabled',
    type: 'boolean',
    default: false,
    comment: '每日总结开关',
  })
  dailySummaryEnabled!: boolean;

  /** 0=当天，1=提前 1 天 */
  @Column({
    name: 'advance_days',
    type: 'int',
    default: 0,
    comment: '提前提醒天数',
  })
  advanceDays!: number;

  /** 微信订阅授权结果快照，如 { vaccine: 'accept' } */
  @Column({
    name: 'subscription_state',
    type: 'jsonb',
    nullable: true,
    comment: '订阅消息授权状态',
  })
  subscriptionState?: Record<string, string> | null;
}
