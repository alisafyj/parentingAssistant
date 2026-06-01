import { describe, expect, it } from 'vitest'
import { isDueProfileBaby, resolveEarlyEduTabLabel, resolveProfileMode } from './baby-profile-mode'

describe('baby-profile-mode', () => {
  it('有出生日期时一律为已出生', () => {
    expect(
      isDueProfileBaby({
        profileMode: 'due',
        birthDate: '2025-01-01',
        expectedDate: '2025-06-01',
      }),
    ).toBe(false)
    expect(resolveProfileMode({ birthDate: '2025-01-01' })).toBe('born')
    expect(resolveEarlyEduTabLabel({ birthDate: '2025-01-01' })).toBe('早教')
  })

  it('无出生日期且有预产期时为预产期', () => {
    expect(
      isDueProfileBaby({
        profileMode: 'due',
        expectedDate: '2025-06-01',
      }),
    ).toBe(true)
    expect(resolveEarlyEduTabLabel({ expectedDate: '2025-06-01' })).toBe('陪伴')
  })
})
