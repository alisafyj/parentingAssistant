/**
 * 游戏内容上下架状态
 *
 * 用于后台/运营维度控制游戏是否进入「本周计划生成池」。
 * 仅 PUBLISHED 状态的游戏可被 plan 生成流程检索到。
 */
export enum GameStatus {
  /** 草稿：仅作者可见 */
  DRAFT = 'draft',
  /** 已发布：参与计划生成 */
  PUBLISHED = 'published',
  /** 已下架：保留历史 plan 引用但不再被分发 */
  ARCHIVED = 'archived',
}
