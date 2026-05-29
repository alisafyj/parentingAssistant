/**
 * 待产包清单勾选记录（按宝宝 + 清单项 code 唯一）。
 */
import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

@Entity({ name: 'prenatal_checklist_records' })
@Unique('uq_prenatal_checklist_baby_item', ['babyId', 'itemCode'])
@Index('idx_prenatal_checklist_baby', ['babyId'])
export class PrenatalChecklistRecord extends BaseEntity {
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 ID' })
  babyId!: string;

  @Column({ name: 'user_id', type: 'uuid', comment: '操作用户 ID' })
  userId!: string;

  @Column({ name: 'item_code', type: 'varchar', length: 80, comment: '清单项 code' })
  itemCode!: string;

  @Column({ name: 'checked', type: 'boolean', default: false })
  checked!: boolean;

  @Column({ name: 'checked_at', type: 'timestamptz', nullable: true })
  checkedAt!: Date | null;

  @Column({ name: 'note', type: 'varchar', length: 500, nullable: true })
  note!: string | null;
}
