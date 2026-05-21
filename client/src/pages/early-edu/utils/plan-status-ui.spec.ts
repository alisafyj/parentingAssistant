import { describe, expect, it } from 'vitest'
import { planStatusClassKey, planStatusLabel } from './plan-status-ui'

describe('plan-status-ui', () => {
  it('maps labels', () => {
    expect(planStatusLabel('joined')).toBe('待互动')
    expect(planStatusLabel('interacted')).toBe('已完成')
  })

  it('maps class keys', () => {
    expect(planStatusClassKey('planned')).toBe('planPlanned')
    expect(planStatusClassKey('skipped')).toBe('planSkipped')
  })
})
