/**
 * 首页卡片跳转：FAQ、今日便签等分流到对应 Tab 或子页。
 */
import Taro from '@tarojs/taro'
import type { DueTodayActionType, TodayActionType } from '../../../api/home'
import {
  setAiPendingPrompt,
  setEarlyEduTabIntent,
  setGrowthTabIntent,
} from '../../../utils/tab-navigation-intent'
import { navigateFaqExercise } from './faq-exercise-navigation'

interface FaqAction {
  text: string
  type: string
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
  action: FaqAction,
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

  if (action.text.includes('喂养') || faq.content.includes('吃奶')) {
    setGrowthTabIntent({ tab: 'feeding', openModal: 'feeding' })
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
    setGrowthTabIntent({ tab: 'sleep' })
    void Taro.switchTab({ url: '/pages/growth/index' })
    return
  }

  if (action.text.includes('排气操')) {
    void navigateFaqExercise(action.text, babyId)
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
      setEarlyEduTabIntent({ tab: 'weekly' })
      void Taro.switchTab({ url: '/pages/early-edu/index' })
      break
    case 'sleep':
      setGrowthTabIntent({ tab: 'sleep', openModal: 'sleep' })
      void Taro.switchTab({ url: '/pages/growth/index' })
      break
    case 'feeding':
      setGrowthTabIntent({ tab: 'feeding', openModal: 'feeding' })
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
