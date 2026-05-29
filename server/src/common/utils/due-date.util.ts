/**
 * 预产期模式日期与孕周计算（与 PRD / due-date-mode-requirements 对齐）。
 *
 * 约定：
 * - `daysUntilDue`：今天到预产期当天的日历日差（过期为负）。
 * - `overdueDays`：超过预产期天数，未过期为 0。
 * - `pregnancyWeek`：按「40 周 - ceil(daysUntilDue/7)」估算，限制 1–40；超出 40 周未来范围返回 null。
 */
const MS_PER_DAY = 86_400_000;
const MAX_PREGNANCY_WEEK = 40;
const OVERDUE_WARNING_DAYS = 7;

export interface DueDateStatus {
  expectedDate: string;
  daysUntilDue: number;
  overdueDays: number;
  pregnancyWeek: number | null;
  pregnancyDayInWeek: number | null;
  isDueToday: boolean;
  isOverdue: boolean;
  isOverdueWarning: boolean;
}

function parseLocalYmd(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) {
    throw new Error(`日期格式无效，期望 YYYY-MM-DD，收到：${ymd}`);
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).setHours(
    0,
    0,
    0,
    0,
  );
}

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).setHours(
    0,
    0,
    0,
    0,
  );
}

/**
 * 根据预产期计算当前状态。
 */
export function computeDueDateStatus(
  expectedDateYmd: string,
  referenceDate: Date = new Date(),
): DueDateStatus {
  const expectedMs = parseLocalYmd(expectedDateYmd);
  const todayMs = startOfLocalDay(referenceDate);
  const diffDays = Math.floor((expectedMs - todayMs) / MS_PER_DAY);
  const daysUntilDue = diffDays;
  const overdueDays = diffDays < 0 ? -diffDays : 0;
  const isDueToday = diffDays === 0;
  const isOverdue = diffDays < 0;
  const isOverdueWarning = overdueDays > OVERDUE_WARNING_DAYS;

  let pregnancyWeek: number | null = null;
  let pregnancyDayInWeek: number | null = null;

  if (diffDays <= MAX_PREGNANCY_WEEK * 7) {
    const rawWeek = MAX_PREGNANCY_WEEK - Math.ceil(diffDays / 7);
    pregnancyWeek = Math.min(
      MAX_PREGNANCY_WEEK,
      Math.max(1, rawWeek),
    );
    const weekStartDiff = (MAX_PREGNANCY_WEEK - pregnancyWeek) * 7;
    pregnancyDayInWeek = Math.min(6, Math.max(0, diffDays - weekStartDiff));
  }

  return {
    expectedDate: expectedDateYmd,
    daysUntilDue,
    overdueDays,
    pregnancyWeek,
    pregnancyDayInWeek,
    isDueToday,
    isOverdue,
    isOverdueWarning,
  };
}

/** 预产期模式顶部展示文案 */
export function buildDueAgeLabel(status: DueDateStatus): string {
  if (status.isDueToday) {
    return '预产期就在今天';
  }
  if (status.isOverdue) {
    return `已超过预产期 ${status.overdueDays} 天`;
  }
  if (status.daysUntilDue === 1) {
    return '距离预产期还有 1 天';
  }
  return `距离预产期还有 ${status.daysUntilDue} 天`;
}
