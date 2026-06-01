import { describe, expect, it } from 'vitest'
import {
  formatAiSessionTime,
  normalizeAiSessionListItem,
  parseSessionTimestamp,
} from './ai-session-time'

describe('parseSessionTimestamp', () => {
  it('解析 ISO 字符串', () => {
    const date = parseSessionTimestamp('2026-05-21T10:00:00+08:00')
    expect(date).not.toBeNull()
    expect(date?.getFullYear()).toBe(2026)
  })

  it('解析空格分隔日期（iOS 兼容）', () => {
    const date = parseSessionTimestamp('2026-05-21 10:00:00')
    expect(date).not.toBeNull()
  })

  it('无效值返回 null', () => {
    expect(parseSessionTimestamp(undefined)).toBeNull()
    expect(parseSessionTimestamp('')).toBeNull()
  })
})

describe('formatAiSessionTime', () => {
  it('无效时间不显示 NaN', () => {
    expect(
      formatAiSessionTime(
        { id: '1', title: 't', summary: 's', updatedAt: '' },
        new Date('2026-05-21T21:00:00+08:00'),
      ),
    ).toBe('--')
  })

  it('今天仅显示时分', () => {
    expect(
      formatAiSessionTime(
        {
          id: '1',
          title: 't',
          summary: 's',
          updatedAt: '2026-05-21T10:05:00+08:00',
        },
        new Date('2026-05-21T21:00:00+08:00'),
      ),
    ).toBe('10:05')
  })
})

describe('normalizeAiSessionListItem', () => {
  it('兼容 snake_case 字段', () => {
    const item = normalizeAiSessionListItem({
      id: '1',
      title: 't',
      summary: 's',
      updatedAt: '',
      updated_at: '2026-05-20T09:00:00+08:00',
    })
    expect(item.updatedAt).toContain('2026-05-20')
  })
})
