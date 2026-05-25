/**
 * 内容库审核状态（游戏库 / 辅食库共用）。
 *
 * 导入脚本仅写入 approved；对外展示需同时满足 status=PUBLISHED。
 */
export enum ContentReviewStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}
