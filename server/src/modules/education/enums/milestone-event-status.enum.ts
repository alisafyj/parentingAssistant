/**
 * 里程碑定义上下架状态。
 *
 * 里程碑定义属于系统内容库，发布后才进入首页推荐和技能树展示。
 */
export enum MilestoneEventStatus {
  /** 草稿：仅供内容维护 */
  DRAFT = 'draft',
  /** 已发布：可展示、可点亮 */
  PUBLISHED = 'published',
  /** 已下架：保留历史达成引用，不再展示给新用户 */
  ARCHIVED = 'archived',
}
