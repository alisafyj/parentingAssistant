/**
 * 游戏库月龄筛选纯函数。
 */
import { AGE_RANGE_OPTIONS } from '../constants'

export function resolveAgeRange(key: string) {
  return AGE_RANGE_OPTIONS.find((item) => item.key === key) ?? AGE_RANGE_OPTIONS[0]
}

export function guessAgeRangeKey(daysSinceBirth?: number): string {
  if (daysSinceBirth === undefined || daysSinceBirth < 0) {
    return AGE_RANGE_OPTIONS[0].key
  }
  const month = Math.floor(daysSinceBirth / 30)
  const matched = AGE_RANGE_OPTIONS.find(
    (item) => month >= item.minAgeMonth && month <= item.maxAgeMonth,
  )
  return matched?.key ?? AGE_RANGE_OPTIONS[AGE_RANGE_OPTIONS.length - 1].key
}
