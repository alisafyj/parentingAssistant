import { describe, expect, it } from 'vitest'
import { HOME_ASSETS } from '../constants'
import { resolveTodayActionIcon, resolveWeekDotStyleKey } from './home-ui'

describe('resolveTodayActionIcon', () => {
  it('maps known action types', () => {
    expect(resolveTodayActionIcon('vaccine')).toBe(HOME_ASSETS.vaccine)
    expect(resolveTodayActionIcon('game')).toBe(HOME_ASSETS.voice)
    expect(resolveTodayActionIcon('sleep')).toBe(HOME_ASSETS.sleep)
  })

  it('falls back to voice icon', () => {
    expect(resolveTodayActionIcon('unknown')).toBe(HOME_ASSETS.voice)
  })
})

describe('resolveWeekDotStyleKey', () => {
  it('maps dot states', () => {
    expect(resolveWeekDotStyleKey('today')).toBe('weekDotToday')
    expect(resolveWeekDotStyleKey('past')).toBe('weekDotPast')
    expect(resolveWeekDotStyleKey('future')).toBe('weekDotFuture')
  })
})
