import { describe, expect, it } from 'vitest'
import { buildGrowthChartModel, buildGrowthChartViewData } from './chart'
import { createGuestGrowthDashboard } from './sample-dashboard'

describe('buildGrowthChartModel', () => {
  it('构建 WHO 区间带与中位线', () => {
    const dashboard = createGuestGrowthDashboard(new Date(2026, 4, 20))
    const model = buildGrowthChartModel(dashboard, 'weightKg', dashboard.baby.birthDate)

    expect(model.hasUserData).toBe(true)
    expect(model.normalBand?.upper.length).toBeGreaterThan(1)
    expect(model.normalBand?.lower.length).toBeGreaterThan(1)
    expect(model.medianLine.length).toBeGreaterThan(1)
    expect(model.xDomain.max).toBeGreaterThan(model.xDomain.min)
    expect(model.yDomain.max).toBeGreaterThan(model.yDomain.min)
  })

  it('空数据时仍保留默认坐标域', () => {
    const model = buildGrowthChartModel(null, 'weightKg')
    expect(model.hasUserData).toBe(false)
    expect(model.yDomain.max).toBeGreaterThan(model.yDomain.min)
  })
})

describe('buildGrowthChartViewData', () => {
  it('兼容旧结构并附带 model', () => {
    const dashboard = createGuestGrowthDashboard(new Date(2026, 4, 20))
    const view = buildGrowthChartViewData(dashboard, 'heightCm', dashboard.baby.birthDate)
    expect(view.model.hasUserData).toBe(true)
    expect(view.points.length).toBeGreaterThan(0)
  })
})
