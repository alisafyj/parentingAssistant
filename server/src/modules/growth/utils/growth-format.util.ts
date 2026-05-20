/**
 * 成长模块展示文案格式化
 */

export function formatMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}分钟`;
  }
  return `${(minutes / 60).toFixed(1).replace(/\.0$/, '')}h`;
}

export function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function durationText(start: Date, end?: Date | null): string {
  if (!end) {
    return '';
  }
  return ` ${formatMinutes(
    Math.round((end.getTime() - start.getTime()) / 60_000),
  )}`;
}

export function stringField(
  data: Record<string, unknown>,
  key: string,
): string | null {
  const value = data[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function numberField(
  data: Record<string, unknown>,
  key: string,
): number | null {
  const value = data[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function formatSolidDetail(
  detail?: Record<string, unknown> | null,
): string {
  if (!detail) {
    return '辅食';
  }
  const foodName = stringField(detail, 'foodName') ?? '辅食';
  const spoons = numberField(detail, 'spoons');
  const grams = numberField(detail, 'grams');
  if (spoons !== null) {
    return `${foodName} ${spoons}勺`;
  }
  if (grams !== null) {
    return `${foodName} ${grams}g`;
  }
  return foodName;
}

export function toNumberOrNull(value?: string | null): number | null {
  if (value === undefined || value === null) {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
