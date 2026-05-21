import { describe, expect, it } from 'vitest'
import { checkEmergencyKeyword } from './emergency-keyword'

describe('emergency-keyword', () => {
  it('命中紧急词时返回拨号信息', () => {
    const result = checkEmergencyKeyword('宝宝呼吸困难，口唇发紫怎么办？')

    expect(result?.flag).toBe('emergency')
    expect(result?.phone).toBe('120')
    expect(result?.matchedKeywords).toContain('呼吸困难')
  })

  it('忽略空格做近似匹配', () => {
    const result = checkEmergencyKeyword('宝宝拒奶超 8 小时了')

    expect(result?.matchedKeywords).toContain('拒奶超8小时')
  })

  it('普通问题不触发', () => {
    expect(checkEmergencyKeyword('宝宝吐奶怎么办？')).toBeNull()
  })
})
