import { describe, expect, it } from 'vitest'
import { getFetalReferenceHints } from './fetal-reference-hints'

describe('getFetalReferenceHints', () => {
  it('returns range placeholders for week 28', () => {
    const hints = getFetalReferenceHints(28, 0)
    expect(hints.bpd).toContain('mm')
    expect(hints.bpd).toContain('–')
    expect(hints.heroWeight).toContain('g')
  })

  it('updates when week changes', () => {
    const w24 = getFetalReferenceHints(24, 0)
    const w32 = getFetalReferenceHints(32, 0)
    expect(w24.bpd).not.toEqual(w32.bpd)
  })
})
