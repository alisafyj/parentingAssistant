import { describe, expect, it } from 'vitest'
import { GROWTH_ASSETS, resolveGrowthHeaderBg } from './constants'

describe('growth constants', () => {
  it('resolveGrowthHeaderBg 按 Tab 切换背景', () => {
    expect(resolveGrowthHeaderBg('born', 'record', 'feeding')).toBe(
      GROWTH_ASSETS.feedingBg,
    )
    expect(resolveGrowthHeaderBg('born', 'record', 'sleep')).toBe(
      GROWTH_ASSETS.sleepBg,
    )
    expect(resolveGrowthHeaderBg('born', 'record', 'growth')).toBe(
      GROWTH_ASSETS.growthBg,
    )
    expect(resolveGrowthHeaderBg('born', 'careHealth', 'feeding')).toBe(
      GROWTH_ASSETS.growthBg,
    )
  })
})
