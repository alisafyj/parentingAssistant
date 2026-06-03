/**
 * 月龄计算（与后端 growth-date.util monthAgeInt 对齐）
 */

function parseLocalYmd(ymd: string): Date {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** 整月数（日历月），用于辅食等按月龄门槛的业务 */
export function monthAgeInt(birthDateYmd: string, atDate?: string | Date): number {
  const birth = parseLocalYmd(birthDateYmd)
  const target =
    atDate instanceof Date
      ? startOfLocalDay(atDate)
      : atDate
        ? parseLocalYmd(atDate)
        : startOfLocalDay(new Date())
  let months =
    (target.getFullYear() - birth.getFullYear()) * 12 +
    (target.getMonth() - birth.getMonth())
  if (target.getDate() < birth.getDate()) {
    months -= 1
  }
  return Math.max(0, months)
}

/** 辅食计划：出生后满 4 个整月才可开启（与 nutrition.service assertSolidFoodReady 一致） */
export const MIN_SOLID_FOOD_MONTH_AGE = 4

export function isSolidFoodEligible(birthDate?: string | null): boolean {
  if (!birthDate) {
    return false
  }
  return monthAgeInt(birthDate) >= MIN_SOLID_FOOD_MONTH_AGE
}
