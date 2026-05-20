/**
 * 创建宝宝页局部类型
 */
export type CreateBabyStep = 1 | 2

export interface CalendarCell {
  key: string
  day: number
  date: Date
  ymd: string
  inCurrentMonth: boolean
}
