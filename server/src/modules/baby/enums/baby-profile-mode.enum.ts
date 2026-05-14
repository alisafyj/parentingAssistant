/**
 * 建档时「日期维度」口径（PRD 2.2.2）
 *
 * - `born`：已出生，`birth_date` 必填，`expected_date` 置空；
 * - `due`：预产期模式，`expected_date` 必填，`birth_date` 置空；
 */
export enum BabyProfileMode {
  BORN = 'born',
  DUE = 'due',
}
