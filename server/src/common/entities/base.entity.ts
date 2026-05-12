import {
  CreateDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * 抽象基础实体
 *
 * 所有业务实体统一继承本类，保证：
 * - 主键统一使用 UUID（PRD 12.1：弱网离线先写、未来多端同步均依赖 UUID）；
 * - 创建/更新时间使用 PostgreSQL 的 `timestamptz`，由 TypeORM 自动维护。
 *
 * 注意：是否启用软删除由具体实体决定（在子类上追加 `@DeleteDateColumn`），
 *      避免在记录类大表上引入不必要的 `deleted_at` 索引开销。
 */
export abstract class BaseEntity {
  /** 主键：UUID v4，由数据库生成 */
  @PrimaryGeneratedColumn('uuid', { comment: '主键 UUID' })
  id!: string;

  /** 记录创建时间（服务器时间，UTC 带时区） */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: '创建时间',
  })
  createdAt!: Date;

  /** 记录更新时间（服务器时间，UTC 带时区） */
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    comment: '更新时间',
  })
  updatedAt!: Date;
}
