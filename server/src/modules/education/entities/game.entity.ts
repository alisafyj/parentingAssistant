import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { GameModule } from '../enums/game-module.enum';
import { GameStatus } from '../enums/game-status.enum';
import { GameLog } from './game-log.entity';
import { Plan } from './plan.entity';

/**
 * 早教游戏内容库
 *
 * 来源：
 * - mermaid `早教本周计划生成与进度更新`：「根据周龄从 game 表按 5 个模块各取 1 个游戏」；
 * - mermaid `实体关系图` GAME 段。
 *
 * 这是一张**运营内容表**（非用户产生数据），由后台维护，
 * Plan 通过 game_id 引用一条游戏作为本周/今日活动的模板。
 */
@Entity({ name: 'games' })
@Index('idx_games_module_age', ['module', 'minAgeMonth', 'maxAgeMonth'])
@Index('idx_games_module_week', ['module', 'minAgeWeek', 'maxAgeWeek'])
@Index('idx_games_status', ['status'])
export class Game extends BaseEntity {
  /** 所属能力模块（大运动/精细动作/语言/认知/社交） */
  @Column({
    type: 'enum',
    enum: GameModule,
    comment: '所属能力模块',
  })
  module!: GameModule;

  /** 游戏标题 */
  @Column({ type: 'varchar', length: 128, comment: '游戏标题' })
  title!: string;

  /** 游戏描述（一段话讲清玩法） */
  @Column({ type: 'text', nullable: true, comment: '游戏描述' })
  description?: string | null;

  /** 游戏目的（如「锻炼颈部力量与视觉追踪」） */
  @Column({ type: 'text', nullable: true, comment: '游戏目的' })
  purpose?: string | null;

  /** 适用最小月龄（含） */
  @Column({
    name: 'min_age_month',
    type: 'int',
    comment: '最小月龄（含）',
  })
  minAgeMonth!: number;

  /** 适用最大月龄（含） */
  @Column({
    name: 'max_age_month',
    type: 'int',
    comment: '最大月龄（含）',
  })
  maxAgeMonth!: number;

  /** 适用最小周龄（含），用于 0-1 岁精准推荐 */
  @Column({
    name: 'min_age_week',
    type: 'int',
    nullable: true,
    comment: '最小周龄（含）',
  })
  minAgeWeek?: number | null;

  /** 适用最大周龄（含），用于 0-1 岁精准推荐 */
  @Column({
    name: 'max_age_week',
    type: 'int',
    nullable: true,
    comment: '最大周龄（含）',
  })
  maxAgeWeek?: number | null;

  /**
   * 能力标签（JSONB）。
   * 例：["大运动", "感官认知"]，便于前端展示与运营检索。
   */
  @Column({
    name: 'ability_tags',
    type: 'jsonb',
    nullable: true,
    comment: '能力标签',
  })
  abilityTags?: string[] | null;

  /** 单次游戏预计时长（分钟） */
  @Column({
    name: 'duration_min',
    type: 'int',
    nullable: true,
    comment: '预计时长（分钟）',
  })
  durationMin?: number | null;

  /** 所需道具（自由文本，如「软积木、毛巾」） */
  @Column({ type: 'text', nullable: true, comment: '所需道具' })
  materials?: string | null;

  /**
   * 步骤（JSONB）。
   * 例：[{ "title": "步骤1", "desc": "..." }, ...]
   */
  @Column({
    type: 'jsonb',
    nullable: true,
    comment: '步骤数组',
  })
  steps?: Array<Record<string, unknown>> | null;

  /** 注意事项 / 安全提示 */
  @Column({ type: 'text', nullable: true, comment: '注意事项' })
  tips?: string | null;

  /** 安全提示列表（JSONB），用于详情页分条展示 */
  @Column({
    name: 'safety_tips',
    type: 'jsonb',
    nullable: true,
    comment: '安全提示列表',
  })
  safetyTips?: string[] | null;

  /** 进阶变体（JSONB），用于详情页扩展玩法 */
  @Column({
    name: 'advanced_variants',
    type: 'jsonb',
    nullable: true,
    comment: '进阶变体',
  })
  advancedVariants?: Array<Record<string, unknown>> | null;

  /** 内容来源 / 参考依据 */
  @Column({ type: 'text', nullable: true, comment: '内容来源' })
  source?: string | null;

  /** 封面图（OSS/COS 链接） */
  @Column({
    name: 'cover_image',
    type: 'varchar',
    length: 512,
    nullable: true,
    comment: '封面图',
  })
  coverImage?: string | null;

  /** 上下架状态 */
  @Column({
    type: 'enum',
    enum: GameStatus,
    default: GameStatus.DRAFT,
    comment: '上下架状态',
  })
  status!: GameStatus;

  /** 引用了该游戏的计划列表（一般为反向查询用） */
  @OneToMany(() => Plan, (plan) => plan.game)
  plans?: Plan[];

  /** 该游戏产生的互动记录 */
  @OneToMany(() => GameLog, (log) => log.game)
  logs?: GameLog[];
}
