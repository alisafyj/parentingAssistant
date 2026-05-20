import { describe, expect, it } from 'vitest'
import { buildGrowthChartViewData } from './chart'
import { createGuestGrowthDashboard } from './sample-dashboard'

describe('buildGrowthChartViewData', () => {
  it('为每个数据点计算 left/bottom', () => {
    const dashboard = createGuestGrowthDashboard(new Date(2026, 4, 20))
    const view = buildGrowthChartViewData(dashboard, 'weightKg')
    expect(view.points.length).toBeGreaterThan(0)
    expect(view.points[0].left).toBeGreaterThanOrEqual(0)
    expect(view.points[0].bottom).toBeGreaterThan(0)
    expect(view.max).toBeGreaterThanOrEqual(view.min)
  })

  it('空数据时返回默认 min/max', () => {
    const view = buildGrowthChartViewData(null, 'weightKg')
    expect(view.points).toEqual([])
    expect(view.min).toBe(0)
    expect(view.max).toBe(1)
  })
})
