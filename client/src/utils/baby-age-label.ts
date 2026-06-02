/**
 * 已出生宝宝「X个月第Y周」展示文案（整月，禁止小数月龄）
 */

function parseLocalYmd(ymd: string): Date {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function calendarMonthAgeInt(birthDateYmd: string, at: Date): number {
  const birth = parseLocalYmd(birthDateYmd)
  const target = startOfLocalDay(at)
  let months =
    (target.getFullYear() - birth.getFullYear()) * 12 +
    (target.getMonth() - birth.getMonth())
  if (target.getDate() < birth.getDate()) {
    months -= 1
  }
  return Math.max(0, months)
}

function daysSinceBirthInt(birthDateYmd: string, at: Date): number {
  const birth = parseLocalYmd(birthDateYmd)
  const target = startOfLocalDay(at)
  return Math.max(
    0,
    Math.floor((target.getTime() - birth.getTime()) / 86_400_000),
  )
}

/** 与成长/首页接口 buildAgeLabel 规则一致，供「我的」等本地计算场景 */
export function formatBornBabyAgeLabel(
  birthDateYmd: string,
  referenceDate: Date = new Date(),
): string {
  const days = daysSinceBirthInt(birthDateYmd, referenceDate)
  const months = calendarMonthAgeInt(birthDateYmd, referenceDate)
  const weekInMonth = Math.floor((days % 30) / 7) + 1
  return `${months}个月第${weekInMonth}周`
}
