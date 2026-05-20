/**
 * 成长模块日期纯函数（本地时区，不含 UTC 偏移业务）
 */

export function parseLocalYmd(ymd: string): Date {
  const [year, month, day] = ymd.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function daysBetweenInclusive(start: Date, end: Date): Date[] {
  const days: Date[] = [];
  let cursor = startOfLocalDay(start);
  const limit = startOfLocalDay(end).getTime();
  while (cursor.getTime() <= limit) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function withHour(date: Date, hour: number): Date {
  const next = new Date(date);
  next.setHours(hour, 0, 0, 0);
  return next;
}

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function monthAge(birthDateYmd: string): number {
  const birth = parseLocalYmd(birthDateYmd);
  const today = startOfLocalDay(new Date());
  let months =
    (today.getFullYear() - birth.getFullYear()) * 12 +
    today.getMonth() -
    birth.getMonth();
  if (today.getDate() < birth.getDate()) {
    months -= 1;
  }
  return Math.max(0, months);
}

export function buildAgeLabel(
  birthDateYmd: string,
  daysSinceBirth: number,
): string {
  const months = monthAge(birthDateYmd);
  const weekInMonth = Math.floor((Math.max(0, daysSinceBirth) % 30) / 7) + 1;
  return `${months}个月第${weekInMonth}周`;
}
