/**
 * 邀请码状态
 *
 * 状态机：
 * - PENDING -> ACCEPTED   被邀请人成功使用邀请码并加入；
 * - PENDING -> EXPIRED    Redis/DB 检查时已过期；
 * - PENDING -> REVOKED    邀请人主动撤销。
 *
 * 备注：实际「是否过期」也可由 expires_at 字段时点判断，
 *      `EXPIRED` 用于异步任务回写终态，避免每次都做时间比较。
 */
export enum InvitationStatus {
  /** 待接受 */
  PENDING = 'pending',
  /** 已接受 */
  ACCEPTED = 'accepted',
  /** 已过期 */
  EXPIRED = 'expired',
  /** 已撤销 */
  REVOKED = 'revoked',
}
