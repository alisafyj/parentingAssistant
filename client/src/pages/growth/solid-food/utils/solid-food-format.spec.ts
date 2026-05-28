import { describe, expect, it } from 'vitest'
import {
  formatGramInputPlaceholder,
  formatSpoonEquivalentHint,
  parseGramsFromFirstTryAmount,
} from './solid-food-format'

describe('parseGramsFromFirstTryAmount', () => {
  it('解析克数文案', () => {
    expect(parseGramsFromFirstTryAmount('15g')).toBe('15')
    expect(parseGramsFromFirstTryAmount('约 20 g')).toBe('20')
  })

  it('将勺数区间换算为克', () => {
    expect(parseGramsFromFirstTryAmount('1-2 小勺')).toBe('11')
    expect(parseGramsFromFirstTryAmount('1-2 勺')).toBe('11')
  })

  it('不将勺数原文作为占位数字', () => {
    expect(formatGramInputPlaceholder('1-2 小勺')).toBe('如 11')
    expect(formatGramInputPlaceholder('蒸软后打泥，初次 1-2 勺。')).toBe('如 11')
  })
})

describe('formatSpoonEquivalentHint', () => {
  it('勺数原文展示换算说明', () => {
    expect(formatSpoonEquivalentHint('1-2 小勺')).toBe('约 1-2 小勺，折合约 11 克')
  })

  it('纯克数不展示勺数说明', () => {
    expect(formatSpoonEquivalentHint('15g')).toBeNull()
  })
})
