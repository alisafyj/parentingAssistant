import { describe, expect, it } from 'vitest'
import { resolveEarlyEduProfileMode } from './resolve-profile-mode'

describe('resolveEarlyEduProfileMode', () => {
  it('档案明确为预产期时返回 due', () => {
    expect(
      resolveEarlyEduProfileMode(
        { id: '1', profileMode: 'due', expectedDate: '2026-08-01' },
        null,
      ),
    ).toBe('due')
  })

  it('无 profileMode 但有预产期字段时推断为 due', () => {
    expect(
      resolveEarlyEduProfileMode(
        { id: '1', expectedDate: '2026-08-01', pregnancyWeek: 20 },
        null,
      ),
    ).toBe('due')
  })

  it('周计划为 due 时返回 due', () => {
    expect(
      resolveEarlyEduProfileMode(
        { id: '1' },
        { mode: 'due', baby: {} } as never,
      ),
    ).toBe('due')
  })

  it('默认返回 born', () => {
    expect(resolveEarlyEduProfileMode({ id: '1', profileMode: 'born' }, null)).toBe(
      'born',
    )
  })
})
