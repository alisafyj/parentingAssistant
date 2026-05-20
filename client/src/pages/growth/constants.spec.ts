import { describe, expect, it } from 'vitest'
import { GROWTH_ASSETS, resolveGrowthHeaderBg } from './constants'

describe('growth constants', () => {
  it('resolveGrowthHeaderBg 按 Tab 切换背景', () => {
    expect(resolveGrowthHeaderBg('feeding')).toBe(GROWTH_ASSETS.feedingBg)
    expect(resolveGrowthHeaderBg('sleep')).toBe(GROWTH_ASSETS.sleepBg)
    expect(resolveGrowthHeaderBg('growth')).toBe(GROWTH_ASSETS.growthBg)
  })
})
