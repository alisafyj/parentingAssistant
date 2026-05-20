/**
 * 成长页图标路径解析（纯函数）
 */
import type { FeedingRecordType } from '../../../api/growth'
import { GROWTH_ASSETS } from '../constants'

export function resolveFeedingIcon(type: FeedingRecordType): string {
  if (type === 'formula') {
    return GROWTH_ASSETS.formula
  }
  if (type === 'solid') {
    return GROWTH_ASSETS.solid
  }
  return GROWTH_ASSETS.breastfeeding
}

export function resolveSleepIcon(displayText: string): string {
  return displayText.includes('夜间') ? GROWTH_ASSETS.nightSleep : GROWTH_ASSETS.nap
}
