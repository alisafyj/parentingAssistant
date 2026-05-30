import { describe, expect, it } from 'vitest'
import { resolveEarlyEduStatusBarBaby } from './resolve-status-bar-baby'

describe('resolveEarlyEduStatusBarBaby', () => {
  it('优先使用周计划接口返回的宝宝信息', () => {
    const result = resolveEarlyEduStatusBarBaby(
      {
        baby: {
          id: 'b1',
          name: '小周',
          ageLabel: '孕 28 周',
          daysSinceBirth: 0,
          gender: 'female',
          weekNumber: 28,
          dayInWeek: 0,
        },
      } as never,
      { id: 'b2', name: '缓存' },
    )
    expect(result?.name).toBe('小周')
    expect(result?.ageLabel).toBe('孕 28 周')
  })

  it('周计划未返回时用 Context 预产期文案', () => {
    const result = resolveEarlyEduStatusBarBaby(null, {
      id: 'b1',
      name: '豆豆',
      profileMode: 'due',
      dueAgeLabel: '孕 12 周 · 第 3 天',
      gender: 'male',
    })
    expect(result?.ageLabel).toBe('孕 12 周 · 第 3 天')
  })
})
