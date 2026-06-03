/**
 * 首页卡片跳转：FAQ、今日便签、游戏卡统一按 targetKind / gameId 分发。
 */
import Taro from '@tarojs/taro'
import type { DueTodayActionType, TodayActionType } from '../../../api/home'
import {
  setAiPendingPrompt,
  setEarlyEduTabIntent,
  setGrowthTabIntent,
} from '../../../utils/tab-navigation-intent'
import {
  navigateToCareTopicDetail,
  navigateToEducationGame,
} from './care-navigation'

export { navigateToEducationGame } from './care-navigation'

export interface HomeFaqAction {
  text: string
  type: string
  targetKind?:
    | 'education_game'
    | 'care_topic'
    | 'growth_feeding'
    | 'growth_sleep'
  gameId?: string
  careTopicCode?: string
  sectionAnchor?: string
}

interface FaqContext {
  title: string
  content: string
}

export function navigateToBabyEdit(babyId: string): void {
  void Taro.navigateTo({
    url: `/pages/mine/baby-edit/index?babyId=${babyId}`,
  })
}

export function navigateToMilestones(highlightId?: string): void {
  const query = highlightId ? `?highlight=${encodeURIComponent(highlightId)}` : ''
  void Taro.navigateTo({ url: `/pages/growth/milestones/index${query}` })
}

export function navigateFromFaqAction(
  action: HomeFaqAction,
  faq: FaqContext,
  babyId?: string,
): void {
  if (action.type === 'ai') {
    const prompt = `${faq.content}。我想了解：${action.text}`
    setAiPendingPrompt(prompt)
    void Taro.switchTab({ url: '/pages/ai-assistant/index' })
    return
  }

  if (action.type !== 'exercise') {
    return
  }

  if (action.targetKind === 'education_game' && action.gameId) {
    navigateToEducationGame(action.gameId)
    return
  }

  if (action.targetKind === 'care_topic' && action.careTopicCode) {
    navigateToCareTopicDetail(action.careTopicCode, {
      sectionAnchor: action.sectionAnchor,
      babyId,
    })
    return
  }

  if (action.targetKind === 'growth_feeding') {
    setGrowthTabIntent({ bornSegment: 'record', tab: 'feeding', openModal: 'feeding' })
    void Taro.switchTab({ url: '/pages/growth/index' })
    return
  }

  if (action.targetKind === 'growth_sleep') {
    if (babyId) {
      void Taro.navigateTo({
        url: `/pages/growth/sleep-pattern/index?babyId=${babyId}`,
      })
      return
    }
    setGrowthTabIntent({ bornSegment: 'record', tab: 'sleep' })
    void Taro.switchTab({ url: '/pages/growth/index' })
    return
  }

  if (action.gameId) {
    navigateToEducationGame(action.gameId)
    return
  }

  // 兼容旧数据：无 target 时按文案兜底
  if (action.text.includes('喂养') || faq.content.includes('吃奶')) {
    setGrowthTabIntent({ bornSegment: 'record', tab: 'feeding', openModal: 'feeding' })
    void Taro.switchTab({ url: '/pages/growth/index' })
    return
  }

  if (
    action.text.includes('睡') ||
    action.text.includes('安睡') ||
    faq.content.includes('睡眠')
  ) {
    if (babyId) {
      void Taro.navigateTo({
        url: `/pages/growth/sleep-pattern/index?babyId=${babyId}`,
      })
      return
    }
    setGrowthTabIntent({ bornSegment: 'record', tab: 'sleep' })
    void Taro.switchTab({ url: '/pages/growth/index' })
    return
  }

  if (action.text.includes('排气操')) {
    navigateToCareTopicDetail('care_baby_gas_relief', {
      sectionAnchor: '排气操',
      babyId,
    })
    return
  }

  setEarlyEduTabIntent({ tab: 'weekly' })
  void Taro.switchTab({ url: '/pages/early-edu/index' })
}

export function navigateFromDueTodayAction(
  type: DueTodayActionType,
  babyId?: string,
): void {
  switch (type) {
    case 'hospital_bag':
      if (babyId) {
        void Taro.navigateTo({
          url: `/pages/prenatal/hospital-bag/index?babyId=${babyId}`,
        })
      }
      break
    case 'birth_transition':
      if (babyId) {
        void Taro.navigateTo({
          url: `/pages/prenatal/birth-transition/index?babyId=${babyId}`,
        })
      }
      break
    case 'overdue_reminder':
    case 'prenatal_tip':
    default:
      break
  }
}

export function navigateFromTodayAction(
  type: TodayActionType,
  babyId?: string,
  scheduleItemId?: string,
  gameId?: string,
): void {
  switch (type) {
    case 'vaccine':
    case 'checkup': {
      const itemQuery = scheduleItemId
        ? `&itemId=${encodeURIComponent(scheduleItemId)}`
        : ''
      if (babyId) {
        void Taro.navigateTo({
          url: `/pages/health/vaccine-schedule/index?babyId=${babyId}${itemQuery}`,
        })
      } else {
        void Taro.navigateTo({
          url: `/pages/health/vaccine-schedule/index${itemQuery ? `?${itemQuery.slice(1)}` : ''}`,
        })
      }
      break
    }
    case 'game':
      if (gameId) {
        navigateToEducationGame(gameId)
      } else {
        setEarlyEduTabIntent({ tab: 'weekly' })
        void Taro.switchTab({ url: '/pages/early-edu/index' })
      }
      break
    case 'sleep':
      setGrowthTabIntent({ bornSegment: 'record', tab: 'sleep', openModal: 'sleep' })
      void Taro.switchTab({ url: '/pages/growth/index' })
      break
    case 'feeding':
      setGrowthTabIntent({ bornSegment: 'record', tab: 'feeding', openModal: 'feeding' })
      void Taro.switchTab({ url: '/pages/growth/index' })
      break
    default:
      if (babyId) {
        void Taro.navigateTo({
          url: `/pages/growth/sleep-pattern/index?babyId=${babyId}`,
        })
      }
  }
}
