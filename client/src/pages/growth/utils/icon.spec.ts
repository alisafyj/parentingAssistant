import { describe, expect, it } from 'vitest'
import { GROWTH_ASSETS } from '../constants'
import { resolveFeedingIcon, resolveSleepIcon } from './icon'

describe('growth icon utils', () => {
  it('resolveFeedingIcon 按类型映射', () => {
    expect(resolveFeedingIcon('breast')).toBe(GROWTH_ASSETS.breastfeeding)
    expect(resolveFeedingIcon('bottle_breast')).toBe(GROWTH_ASSETS.breastfeeding)
    expect(resolveFeedingIcon('formula')).toBe(GROWTH_ASSETS.formula)
    expect(resolveFeedingIcon('solid')).toBe(GROWTH_ASSETS.solid)
  })

  it('resolveSleepIcon 夜间/小睡', () => {
    expect(resolveSleepIcon('夜间睡眠 10h')).toBe(GROWTH_ASSETS.nightSleep)
    expect(resolveSleepIcon('小睡 1.5h')).toBe(GROWTH_ASSETS.nap)
  })
})
