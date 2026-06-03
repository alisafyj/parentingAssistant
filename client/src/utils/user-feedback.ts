/**
 * 用户反馈本地队列（帮助页提交，后续可对接服务端）
 */
import Taro from '@tarojs/taro'
import { STORAGE_USER_FEEDBACK } from '../constants/storage-keys'

export interface UserFeedbackRecord {
  id: string
  content: string
  contact?: string
  createdAt: string
}

const MAX_RECORDS = 20

export function listUserFeedback(): UserFeedbackRecord[] {
  try {
    const raw = Taro.getStorageSync(STORAGE_USER_FEEDBACK) as string
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw) as UserFeedbackRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function appendUserFeedback(
  content: string,
  contact?: string,
): UserFeedbackRecord {
  const record: UserFeedbackRecord = {
    id: `${Date.now()}`,
    content: content.trim(),
    contact: contact?.trim() || undefined,
    createdAt: new Date().toISOString(),
  }
  const next = [record, ...listUserFeedback()].slice(0, MAX_RECORDS)
  Taro.setStorageSync(STORAGE_USER_FEEDBACK, JSON.stringify(next))
  return record
}
