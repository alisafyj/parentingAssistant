/**
 * AI 助手 API 封装。
 */
import { normalizeAiSessionListItem } from '../utils/ai-session-time'
import { del, get, post, uploadFile } from '../utils/request'
import {
  sendAiMessageStreamRequest,
  type AiStreamRequestHandlers,
} from '../utils/ai-stream-request'

export enum AiMessageRole {
  USER = 1,
  ASSISTANT = 2,
  SYSTEM = 3,
}

export enum AiSafetyFlag {
  NORMAL = 0,
  EMERGENCY = 1,
}

export interface FivePartAnswer {
  disclaimer: string
  possibleReasons: string[]
  suggestedActions: string[]
  avoidActions: string[]
  dangerSignals: string[]
  sources: string[]
  followUps: string[]
}

export type AiAnswerType = 'symptom' | 'advice' | 'howto' | 'knowledge'

export interface AiAnswerSection {
  key: string
  title: string
  items: string[]
  level?: 'normal' | 'warning'
}

export interface AiStructuredAnswer {
  disclaimer: string
  answerType: AiAnswerType
  sections: AiAnswerSection[]
  followUps: string[]
}

export interface EmergencyResponse {
  flag: 'emergency'
  message: string
  phone: string
  matchedKeywords: string[]
}

export interface AiMessageView {
  id: string
  role: AiMessageRole
  content: string
  structuredContent?: AiStructuredAnswer | FivePartAnswer | EmergencyResponse | null
  safetyFlag: AiSafetyFlag
  createdAt: string
}

export interface AiSessionDetailView {
  id: string
  title: string
  babyId: string
  messages: AiMessageView[]
}

export interface AiSessionListItem {
  id: string
  title: string
  summary: string
  updatedAt: string
}

export interface AiSessionListView {
  items: AiSessionListItem[]
  total: number
  page: number
  limit: number
}

export interface SendAiMessageResult {
  sessionId: string
  contextExpired?: boolean
  userMessage: AiMessageView
  assistantMessage: AiMessageView
  emergency?: EmergencyResponse
}

export interface AiPresetQuestionsView {
  profileMode: 'born' | 'due'
  babyLabel: string
  categories: Array<{
    key: string
    label: string
    icon?: string
    questions: string[]
  }>
}

export function getAiPresetQuestions(babyId?: string): Promise<AiPresetQuestionsView> {
  return get<AiPresetQuestionsView>('/ai/preset-questions', babyId ? { babyId } : undefined)
}

export function createAiSession(babyId?: string): Promise<AiSessionDetailView> {
  return post<AiSessionDetailView>('/ai/sessions', { babyId })
}

export function listAiSessions(params?: {
  page?: number
  limit?: number
}): Promise<AiSessionListView> {
  return get<AiSessionListView>('/ai/sessions', params).then((view) => ({
    ...view,
    items: view.items.map((item) => normalizeAiSessionListItem(item)),
  }))
}

export function getAiSession(sessionId: string): Promise<AiSessionDetailView> {
  return get<AiSessionDetailView>(`/ai/sessions/${sessionId}`)
}

export function deleteAiSession(sessionId: string): Promise<{ success: true }> {
  return del<{ success: true }>(`/ai/sessions/${sessionId}`)
}

export interface SendAiMessageOptions {
  careTopicCode?: string
}

export function sendAiMessage(
  sessionId: string,
  content: string,
  options?: SendAiMessageOptions,
): Promise<SendAiMessageResult> {
  return post<SendAiMessageResult>(`/ai/sessions/${sessionId}/messages`, {
    content,
    careTopicCode: options?.careTopicCode,
  })
}

export function sendAiMessageStream(
  sessionId: string,
  content: string,
  handlers: AiStreamRequestHandlers,
  options?: SendAiMessageOptions,
): Promise<void> {
  return sendAiMessageStreamRequest(
    sessionId,
    { content, careTopicCode: options?.careTopicCode },
    handlers,
  )
}

export interface SpeechToTextResult {
  text: string
}

/** 上传录音并由服务端转写为文本（个人小程序可用，无需微信插件） */
export function speechToText(filePath: string): Promise<SpeechToTextResult> {
  return uploadFile<SpeechToTextResult>('/ai/speech-to-text', filePath, 'file')
}
