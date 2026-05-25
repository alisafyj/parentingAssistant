import { get, post } from '../utils/request'

export type ExportRangeType = 1 | 2 | 3
export type ExportFileFormat = 1 | 2
export type ExportJobStatus = 0 | 1 | 2 | 3

export interface ExportJobView {
  id: string
  babyId: string
  rangeType: ExportRangeType
  startDate: string
  endDate: string
  fileFormat: ExportFileFormat
  status: ExportJobStatus
  fileName: string | null
  errorMessage: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateExportJobPayload {
  rangeType: ExportRangeType
  fileFormat: ExportFileFormat
  startDate?: string
  endDate?: string
}

export function createExportJob(
  babyId: string,
  payload: CreateExportJobPayload,
): Promise<ExportJobView> {
  return post<ExportJobView>(`/export/baby/${babyId}/jobs`, payload)
}

export function getExportJob(jobId: string): Promise<ExportJobView> {
  return get<ExportJobView>(`/export/jobs/${jobId}`)
}

export function buildExportDownloadUrl(jobId: string): string {
  const base = (process.env.TARO_APP_API ?? '').replace(/\/$/, '')
  return `${base}/export/jobs/${jobId}/download`
}
