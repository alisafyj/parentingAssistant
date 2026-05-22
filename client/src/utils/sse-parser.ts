/**
 * SSE 文本解析工具。
 *
 * 纯函数独立存放，便于在非小程序运行时中单测。
 */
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
