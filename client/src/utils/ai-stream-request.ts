/**
 * AI SSE 流式请求工具（微信小程序 chunked 传输）。
 */
import Taro from '@tarojs/taro'
import type {
  EmergencyResponse,
  SendAiMessageResult,
} from '../api/ai'
import { readAuthSnapshot } from './token-sync'

function getBaseUrl(): string {
  const base = process.env.TARO_APP_API ?? ''
  return base.replace(/\/$/, '')
}

function buildFullUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${getBaseUrl()}${normalized}`
}

function decodeChunk(data: ArrayBuffer): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(new Uint8Array(data))
  }

  const bytes = new Uint8Array(data)
  let result = ''
  for (let index = 0; index < bytes.length; index += 1) {
    result += String.fromCharCode(bytes[index] ?? 0)
  }
  try {
    return decodeURIComponent(escape(result))
  } catch {
    return result
  }
}

export interface ParsedSseEvent {
  event: string
  data: string
}

export function parseSseBuffer(buffer: string): {
  events: ParsedSseEvent[]
  remainder: string
} {
  const blocks = buffer.split('\n\n')
  const remainder = blocks.pop() ?? ''
  const events: ParsedSseEvent[] = []

  blocks.forEach((block) => {
    const trimmed = block.trim()
    if (!trimmed) {
      return
    }

    let eventName = 'message'
    const dataLines: string[] = []

    trimmed.split('\n').forEach((line) => {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
        return
      }
      if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim())
      }
    })

    if (dataLines.length > 0) {
      events.push({
        event: eventName,
        data: dataLines.join('\n'),
      })
    }
  })

  return { events, remainder }
}

export interface AiStreamRequestHandlers {
  onMeta?: (data: {
    sessionId: string
    userMessage: SendAiMessageResult['userMessage']
    contextExpired?: boolean
  }) => void
  onDelta?: (data: { displayText: string }) => void
  onDone?: (data: SendAiMessageResult) => void
  onEmergency?: (data: {
    sessionId: string
    userMessage: SendAiMessageResult['userMessage']
    assistantMessage: SendAiMessageResult['assistantMessage']
    emergency: EmergencyResponse
  }) => void
  onError?: (message: string) => void
}

interface ChunkCapableTask {
  onChunkReceived?: (
    callback: (res: { data: ArrayBuffer }) => void,
  ) => void
  abort?: () => void
}

function dispatchStreamEvent(
  event: ParsedSseEvent,
  handlers: AiStreamRequestHandlers,
): void {
  try {
    const payload = JSON.parse(event.data) as unknown
    switch (event.event) {
      case 'meta':
        handlers.onMeta?.(payload as NonNullable<AiStreamRequestHandlers['onMeta']> extends (
          data: infer T,
        ) => void
          ? T
          : never)
        break
      case 'delta':
        handlers.onDelta?.(payload as { displayText: string })
        break
      case 'done':
        handlers.onDone?.(payload as SendAiMessageResult)
        break
      case 'emergency':
        handlers.onEmergency?.(
          payload as NonNullable<AiStreamRequestHandlers['onEmergency']> extends (
            data: infer T,
          ) => void
            ? T
            : never,
        )
        break
      case 'error':
        handlers.onError?.((payload as { message?: string }).message ?? 'AI 服务暂时不可用')
        break
      default:
        break
    }
  } catch {
    handlers.onError?.('流式响应解析失败')
  }
}

/**
 * 以 SSE 方式发送 AI 消息，适用于微信小程序 enableChunked 流式消费。
 */
export function sendAiMessageStreamRequest(
  sessionId: string,
  content: string,
  handlers: AiStreamRequestHandlers,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const snap = readAuthSnapshot()
    let buffer = ''
    let settled = false

    const finish = (error?: Error) => {
      if (settled) {
        return
      }
      settled = true
      if (error) {
        reject(error)
        return
      }
      resolve()
    }

    const task = Taro.request({
      url: buildFullUrl(`/ai/sessions/${sessionId}/messages/stream`),
      method: 'POST',
      enableChunked: true,
      header: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(snap.accessToken
          ? { Authorization: `Bearer ${snap.accessToken}` }
          : {}),
      },
      data: { content },
      success: (response) => {
        const statusCode = response.statusCode ?? 0
        if (statusCode >= 400) {
          handlers.onError?.('AI 服务暂时不可用，请稍后再试')
          finish(new Error(`stream request failed: ${statusCode}`))
          return
        }

        if (buffer.trim()) {
          const parsed = parseSseBuffer(`${buffer}\n\n`)
          parsed.events.forEach((event) => dispatchStreamEvent(event, handlers))
        }
        finish()
      },
      fail: (error) => {
        handlers.onError?.('网络异常')
        finish(error instanceof Error ? error : new Error('stream request failed'))
      },
    }) as unknown as ChunkCapableTask

    task.onChunkReceived?.((chunk) => {
      buffer += decodeChunk(chunk.data)
      const parsed = parseSseBuffer(buffer)
      buffer = parsed.remainder
      parsed.events.forEach((event) => dispatchStreamEvent(event, handlers))
    })
  })
}
