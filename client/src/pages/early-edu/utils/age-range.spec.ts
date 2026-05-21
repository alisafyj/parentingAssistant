import { describe, expect, it } from 'vitest'
import { guessAgeRangeKey, resolveAgeRange } from './age-range'

describe('age-range', () => {
  it('resolves known range', () => {
    expect(resolveAgeRange('4-6').label).toBe('4-6个月')
  })

  it('falls back to first range', () => {
    expect(resolveAgeRange('missing').key).toBe('0-3')
  })

  it('guesses range by days since birth', () => {
    expect(guessAgeRangeKey(150)).toBe('4-6')
  })
})
