/**
 * 周龄计算（与 PRD / .cursorrules 一致）
 *
 * - 出生日当天为第 0 周第 0 天；
 * - 满 7 天进入第 1 周：`weekNumber = floor(日历日差 / 7)`；
 * - **时区**：`referenceDate` 使用服务器本地日历日（Node 进程时区），与数据库 `date` 字段按「年月日」对齐比较，
 *   避免把 `birth_date` 误当成 UTC 午夜导致跨日偏差。
 */

export interface WeekAgeResult {
  /** 第几周（0 起算） */
  weekNumber: number;
  /** 当前周内第几天（0–6，0 表示该周起始日） */
  dayInWeek: number;
  /** 相对出生日的日历天数（出生当日为 0） */
  daysSinceBirth: number;
}

const MS_PER_DAY = 86_400_000;

/**
 * 将 `YYYY-MM-DD` 转为「该日期在服务器本地时区的日历锚点」的 UTC 毫秒时间戳（仅日期，时间为 00:00:00.000 local）。
 */
function parseLocalDateYmd(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) {
    throw new Error(`出生日期格式无效，期望 YYYY-MM-DD，收到：${ymd}`);
  }
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  return new Date(y, mo - 1, d).setHours(0, 0, 0, 0);
}

/** 服务器「今天」0 点本地时间戳 */
function startOfLocalDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).setHours(
    0,
    0,
    0,
    0,
  );
}

/**
 * 根据出生日期计算当前周龄。
 *
 * @param birthDateYmd 数据库 `date` 类型字符串 `YYYY-MM-DD`
 * @param referenceDate 参考时刻，默认 `new Date()`（服务器当前时间）
 */
export function computeWeekAge(
  birthDateYmd: string,
  referenceDate: Date = new Date(),
): WeekAgeResult {
  const birthMs = parseLocalDateYmd(birthDateYmd);
  const refMs = startOfLocalDay(referenceDate);
  const diffDays = Math.floor((refMs - birthMs) / MS_PER_DAY);

  if (diffDays < 0) {
    return {
      weekNumber: 0,
      dayInWeek: 0,
      daysSinceBirth: diffDays,
    };
  }

  const weekNumber = Math.floor(diffDays / 7);
  const dayInWeek = diffDays % 7;

  return {
    weekNumber,
    dayInWeek,
    daysSinceBirth: diffDays,
  };
}
