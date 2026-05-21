import { describe, expect, it } from 'vitest'
import type { AiSessionListItem } from '../../../api/ai'
import { groupAiSessionsByDate } from './history-group'

function item(id: string, updatedAt: string): AiSessionListItem {
  return {
    id,
    title: id,
    summary: 'summary',
    updatedAt,
  }
}

describe('history-group', () => {
  it('按今天、昨天、更早分组', () => {
    const groups = groupAiSessionsByDate(
      [
        item('today', '2026-05-21T10:00:00+08:00'),
        item('yesterday', '2026-05-20T09:00:00+08:00'),
        item('earlier', '2026-05-18T09:00:00+08:00'),
      ],
      new Date('2026-05-21T21:00:00+08:00'),
    )

    expect(groups.map((group) => group.label)).toEqual(['今天', '昨天', '更早'])
    expect(groups[0].items[0].id).toBe('today')
    expect(groups[1].items[0].id).toBe('yesterday')
    expect(groups[2].items[0].id).toBe('earlier')
  })

  it('过滤空分组', () => {
    const groups = groupAiSessionsByDate(
      [item('today', '2026-05-21T10:00:00+08:00')],
      new Date('2026-05-21T21:00:00+08:00'),
    )

    expect(groups).toHaveLength(1)
    expect(groups[0].key).toBe('today')
  })
})
