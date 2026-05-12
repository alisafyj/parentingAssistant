/**
 * 宝宝性别
 *
 * 来源：PRD 2.2.2「👦 男宝 / 👧 女宝 / 暂不透露」三选一。
 * 备注：使用字符串值而非数字魔法值，便于 PG 端直接读取语义。
 */
export enum Gender {
  /** 男宝 */
  MALE = 'male',
  /** 女宝 */
  FEMALE = 'female',
  /** 暂不透露 */
  UNDISCLOSED = 'undisclosed',
}
