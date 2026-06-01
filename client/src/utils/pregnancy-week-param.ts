/**
 * 首页 / 仪表盘请求中的孕周参数：仅 1–40 有效，避免把已出生周龄 0 误传为孕周。
 */
export function pickValidPregnancyWeek(
  ...candidates: Array<number | null | undefined>
): number | undefined {
  for (const value of candidates) {
    if (typeof value === 'number' && value >= 1 && value <= 40) {
      return value
    }
  }
  return undefined
}
