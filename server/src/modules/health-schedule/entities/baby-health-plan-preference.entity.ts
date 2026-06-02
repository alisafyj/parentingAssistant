/**
 * 宝宝二类疫苗/五联等生成偏好
 */
import { Column, Entity, Index, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

@Entity({ name: 'baby_health_plan_preferences' })
@Unique('uq_baby_health_plan_pref_baby', ['babyId'])
@Index('idx_baby_health_plan_pref_baby', ['babyId'])
export class BabyHealthPlanPreference extends BaseEntity {
  @Column({ name: 'baby_id', type: 'uuid', comment: '宝宝 ID' })
  babyId!: string;

  @Column({
    name: 'use_pentavalent_replacement',
    type: 'boolean',
    default: true,
    comment: '默认五联替代百白破+脊灰灭活前期剂次',
  })
  usePentavalentReplacement!: boolean;

  @Column({
    name: 'disabled_definition_codes',
    type: 'jsonb',
    default: () => "'[]'",
    comment: '关闭的标准库编码列表',
  })
  disabledDefinitionCodes!: string[];
}
