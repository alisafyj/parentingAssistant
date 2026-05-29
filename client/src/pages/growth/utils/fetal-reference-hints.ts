/**
 * 按孕周生成 B 超录入 placeholder（P10–P90 参考区间，与后端标准表一致）
 */
import standardsData from '../data/fetal-growth-standards.zh.json'

interface PercentileTriple {
  p10: number
  p50: number
  p90: number
}

interface WeekRow {
  pregnancyWeek: number
  efwGrams: PercentileTriple
  bpdMm: PercentileTriple
  acMm: PercentileTriple
  flMm: PercentileTriple
  hcMm: PercentileTriple
}

const WEEKS = (standardsData as { weeks: WeekRow[] }).weeks

function clampWeek(week: number): number {
  const min = WEEKS[0]?.pregnancyWeek ?? 14
  const max = WEEKS[WEEKS.length - 1]?.pregnancyWeek ?? 40
  return Math.max(min, Math.min(max, week))
}

function interpolateTriple(
  lower: PercentileTriple,
  upper: PercentileTriple,
  ratio: number,
): PercentileTriple {
  return {
    p10: Math.round(lower.p10 + (upper.p10 - lower.p10) * ratio),
    p50: Math.round(lower.p50 + (upper.p50 - lower.p50) * ratio),
    p90: Math.round(lower.p90 + (upper.p90 - lower.p90) * ratio),
  }
}

function resolveWeekRow(gestationalWeeks: number): WeekRow | null {
  if (WEEKS.length === 0) {
    return null
  }
  const clamped = clampWeek(gestationalWeeks)
  const lowerWeek = Math.floor(clamped)
  const upperWeek = Math.ceil(clamped)
  const lower = WEEKS.find((w) => w.pregnancyWeek === lowerWeek)
  const upper = WEEKS.find((w) => w.pregnancyWeek === upperWeek)
  if (!lower || !upper) {
    return null
  }
  if (lowerWeek === upperWeek) {
    return lower
  }
  const ratio = clamped - lowerWeek
  return {
    pregnancyWeek: clamped,
    efwGrams: interpolateTriple(lower.efwGrams, upper.efwGrams, ratio),
    bpdMm: interpolateTriple(lower.bpdMm, upper.bpdMm, ratio),
    acMm: interpolateTriple(lower.acMm, upper.acMm, ratio),
    flMm: interpolateTriple(lower.flMm, upper.flMm, ratio),
    hcMm: interpolateTriple(lower.hcMm, upper.hcMm, ratio),
  }
}

function rangePlaceholder(triple: PercentileTriple, unit: string): string {
  return `参考约 ${triple.p10}–${triple.p90} ${unit}（中位 ${triple.p50}）`
}

export interface FetalReferenceHints {
  pregnancyWeekLabel: string
  pregnancyDayLabel: string
  bpd: string
  ac: string
  fl: string
  hc: string
  note: string
  heroWeight: string
  heroWeekText: string
}

/** 根据孕周+天生成各输入框 placeholder */
export function getFetalReferenceHints(
  pregnancyWeek: number,
  pregnancyDay: number,
): FetalReferenceHints {
  const week = Number.isFinite(pregnancyWeek) ? pregnancyWeek : 28
  const day = Math.max(0, Math.min(6, pregnancyDay || 0))
  const ga = week + day / 7
  const row = resolveWeekRow(ga)

  if (!row) {
    return {
      pregnancyWeekLabel: '如 28',
      pregnancyDayLabel: '0–6',
      bpd: '单位 mm，见报告',
      ac: '单位 mm，见报告',
      fl: '单位 mm，见报告',
      hc: '单位 mm，见报告',
      note: '如：大排畸、36 周复查',
      heroWeight: '',
      heroWeekText: `孕 ${week} 周+${day} 天`,
    }
  }

  const w = row.efwGrams
  return {
    pregnancyWeekLabel: `当前约 ${Math.floor(ga)} 周，可改`,
    pregnancyDayLabel: '0–6，与报告一致即可',
    bpd: rangePlaceholder(row.bpdMm, 'mm'),
    ac: rangePlaceholder(row.acMm, 'mm'),
    fl: rangePlaceholder(row.flMm, 'mm'),
    hc: rangePlaceholder(row.hcMm, 'mm'),
    note: '如：大排畸、36 周复查',
    heroWeight: `${w.p10}–${w.p90} g（中位 ${w.p50}）`,
    heroWeekText: `孕 ${week} 周 + ${day} 天 · 同孕周参考`,
  }
}
