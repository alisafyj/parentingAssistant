import { get } from '../utils/request'

export type ReportType = 1 | 2

export interface ReportSummaryView {
  id: string
  reportType: ReportType
  weekNumber: number | null
  periodStart: string
  periodEnd: string
  title: string
  summary: string | null
  createdAt: string
}

export interface BabyPeriodSnapshot {
  baby: { id: string; name: string; gender: string }
  period: { start: string; end: string }
  feeding: {
    totalCount: number
    totalAmountMl: number
    breastCount: number
    formulaCount: number
    solidCount: number
  }
  sleep: {
    totalMinutes: number
    recordCount: number
    napCount: number
  }
  growth: {
    recordCount: number
    latestWeightKg: number | null
    latestHeightCm: number | null
  }
  milestones: Array<{ code: string; title: string; achievedDate: string }>
  earlyEducation: { interactionCount: number }
}

export interface ReportDetailView extends ReportSummaryView {
  snapshot: BabyPeriodSnapshot
}

export function getLatestWeeklyReport(babyId: string): Promise<ReportSummaryView | null> {
  return get<ReportSummaryView | null>(`/report/baby/${babyId}/weekly/latest`)
}

export function getReportDetail(
  babyId: string,
  reportId: string,
): Promise<ReportDetailView> {
  return get<ReportDetailView>(`/report/baby/${babyId}/reports/${reportId}`)
}

export function formatReportPeriod(start: string, end: string): string {
  const s = new Date(`${start}T00:00:00`)
  const e = new Date(`${end}T00:00:00`)
  return `${s.getMonth() + 1}月${s.getDate()}日 - ${e.getMonth() + 1}月${e.getDate()}日`
}
