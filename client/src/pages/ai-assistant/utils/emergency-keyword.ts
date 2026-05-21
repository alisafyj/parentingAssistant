/**
 * AI 前端紧急词预检。
 *
 * 前端预检只做体验拦截；后端安全围栏仍是最终兜底。
 */
import type { EmergencyResponse } from '../../../api/ai'

export const AI_EMERGENCY_PHONE = '120'

const EMERGENCY_KEYWORDS = [
  '抽搐',
  '惊厥',
  '呼吸困难',
  '口唇发紫',
  '无意识',
  '昏迷',
  '高热不退',
  '便血',
  '频繁喷射性呕吐',
  '喷射性呕吐',
  '拒奶超8小时',
  '拒奶超 8 小时',
  '脱水明显',
  '呛奶窒息',
  '坠落',
  '烫伤',
  '误吞异物',
  '严重腹痛',
  '规律宫缩',
  '大量出血',
  '破水',
  '胎动骤减',
  '严重头痛',
  '视力模糊',
]

function normalize(value: string): string {
  return value.replace(/\s+/g, '').toLowerCase()
}

export function checkEmergencyKeyword(content: string): EmergencyResponse | null {
  const normalized = normalize(content)
  const matchedKeywords = EMERGENCY_KEYWORDS.filter((keyword) =>
    normalized.includes(normalize(keyword)),
  )

  if (matchedKeywords.length === 0) {
    return null
  }

  return {
    flag: 'emergency',
    message: '请立即就医，点击查看详细说明',
    phone: AI_EMERGENCY_PHONE,
    matchedKeywords,
  }
}
