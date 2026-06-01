import { describe, expect, it } from 'vitest'
import { isDefaultDueBabyName } from './baby-default-names'

describe('isDefaultDueBabyName', () => {
  it('识别默认待产小名', () => {
    expect(isDefaultDueBabyName('待产宝宝')).toBe(true)
    expect(isDefaultDueBabyName('待产宝宝2')).toBe(true)
  })

  it('自定义小名返回 false', () => {
    expect(isDefaultDueBabyName('小橙子')).toBe(false)
    expect(isDefaultDueBabyName('待产宝宝豆')).toBe(false)
  })
})
