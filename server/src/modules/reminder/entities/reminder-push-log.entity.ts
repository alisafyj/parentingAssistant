/**
 * 提醒推送日志（P1 无模板 ID 时写 mock 记录便于联调）
 */
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { ReminderPushStatus } from '../enums/reminder-push-status.enum';
import { ReminderType } from '../enums/reminder-type.enum';

@Entity({ name: 'reminder_push_logs' })
@Index('idx_reminder_push_baby_time', ['babyId', 'scheduledAt'])
export class ReminderPushLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'baby_id', type: 'uuid' })
  babyId!: string;

  @Column({ type: 'enum', enum: ReminderType })
  reminderType!: ReminderType;

  @Column({ type: 'enum', enum: ReminderPushStatus, default: ReminderPushStatus.MOCK_SENT })
  status!: ReminderPushStatus;

  @Column({ type: 'jsonb', nullable: true })
  payload?: Record<string, unknown> | null;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt?: Date | null;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt?: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
