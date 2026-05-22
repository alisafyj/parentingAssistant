import { describe, expect, it } from 'vitest'
import { parseSseBuffer } from './sse-parser'

describe('parseSseBuffer', () => {
  it('解析完整 SSE 事件', () => {
    const buffer =
      'event: meta\n' +
      'data: {"sessionId":"s1"}\n\n' +
      'event: delta\n' +
      'data: {"displayText":"你好"}\n\n'

    const parsed = parseSseBuffer(buffer)
    expect(parsed.events).toEqual([
      { event: 'meta', data: '{"sessionId":"s1"}' },
      { event: 'delta', data: '{"displayText":"你好"}' },
    ])
    expect(parsed.remainder).toBe('')
  })

  it('保留未完整的尾部片段', () => {
    const buffer = 'event: delta\ndata: {"displayText":"生成中'
    const parsed = parseSseBuffer(buffer)

    expect(parsed.events).toEqual([])
    expect(parsed.remainder).toBe(buffer)
  })
})
