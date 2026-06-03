/**
 * 照护专题跳转
 */
import Taro from '@tarojs/taro'
import {
  setAiPendingPrompt,
  setEarlyEduTabIntent,
  setGrowthTabIntent,
} from '../../../utils/tab-navigation-intent'

export function navigateToCareTopicsList(options: {
  audience: 'baby' | 'maternal'
  babyId?: string
  weekNumber?: number
  pregnancyWeek?: number
}): void {
  const query = [
    `audience=${encodeURIComponent(options.audience)}`,
    options.babyId ? `babyId=${encodeURIComponent(options.babyId)}` : '',
    options.weekNumber != null
      ? `weekNumber=${encodeURIComponent(String(options.weekNumber))}`
      : '',
    options.pregnancyWeek != null
      ? `pregnancyWeek=${encodeURIComponent(String(options.pregnancyWeek))}`
      : '',
  ]
    .filter(Boolean)
    .join('&')
  void Taro.navigateTo({
    url: `/pages/growth/care-topics/index?${query}`,
  })
}

export function navigateToCareTopicDetail(
  code: string,
  options?: { sectionAnchor?: string; babyId?: string },
): void {
  const query = [
    `code=${encodeURIComponent(code)}`,
    options?.babyId ? `babyId=${encodeURIComponent(options.babyId)}` : '',
    options?.sectionAnchor
      ? `anchor=${encodeURIComponent(options.sectionAnchor)}`
      : '',
  ]
    .filter(Boolean)
    .join('&')
  void Taro.navigateTo({
    url: `/pages/growth/care-topic-detail/index?${query}`,
  })
}

export function navigateToGrowthCareGuide(audience: 'baby' | 'maternal'): void {
  if (audience === 'maternal') {
    setGrowthTabIntent({
      prenatalSegment: 'carePreview',
      prenatalTab: 'maternal',
    })
  } else {
    setGrowthTabIntent({
      bornSegment: 'careHealth',
      careHealthTab: 'care',
    })
  }
  void Taro.switchTab({ url: '/pages/growth/index' })
}

export function navigateToEducationGame(gameId: string): void {
  setEarlyEduTabIntent({ tab: 'library', openGameId: gameId })
  void Taro.switchTab({ url: '/pages/early-edu/index' })
}

export function navigateToAiWithCareTopic(
  prompt: string,
  careTopicCode: string,
): void {
  setAiPendingPrompt(prompt, careTopicCode)
  void Taro.switchTab({ url: '/pages/ai-assistant/index' })
}
