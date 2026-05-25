/**
 * 食物库内容状态。
 */
export enum FoodItemStatus {
  /** 草稿，不参与推荐 */
  DRAFT = 'draft',
  /** 已发布，可进入食物库与自动计划 */
  PUBLISHED = 'published',
  /** 已下架，历史计划保留引用 */
  ARCHIVED = 'archived',
}
