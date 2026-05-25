import { get, patch } from '../utils/request'

export interface ReminderPreferenceView {
  babyId: string
  vaccineEnabled: boolean
  checkupEnabled: boolean
  dailySummaryEnabled: boolean
  advanceDays: number
  subscriptionState: Record<string, string>
  templateIds: {
    vaccine: string | null
    checkup: string | null
    dailySummary: string | null
  }
}

export interface UpdateReminderPreferencePayload {
  vaccineEnabled?: boolean
  checkupEnabled?: boolean
  dailySummaryEnabled?: boolean
  advanceDays?: number
  subscriptionState?: Record<string, string>
}

export function getReminderPreferences(babyId: string): Promise<ReminderPreferenceView> {
  return get<ReminderPreferenceView>('/reminder/preferences', { babyId })
}

export function updateReminderPreferences(
  babyId: string,
  payload: UpdateReminderPreferencePayload,
): Promise<ReminderPreferenceView> {
  return patch<ReminderPreferenceView>(`/reminder/preferences?babyId=${babyId}`, payload)
}
