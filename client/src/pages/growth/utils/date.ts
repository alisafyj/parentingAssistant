/**
 * 成长页日期时间工具（纯函数，便于单测）
 */

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function toHm(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** 将本地日期+时间拼为 ISO 字符串提交后端 */
export function combineLocalDateTime(date: string, time: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return new Date(year, month - 1, day, hour, minute, 0).toISOString()
}

export function numberOrUndefined(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return undefined
  }
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : undefined
}

export function formatHours(minutes: number): string {
  return (minutes / 60).toFixed(1).replace(/\.0$/, '')
}
