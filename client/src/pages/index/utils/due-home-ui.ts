/**
 * 预产期首页展示辅助：卡片图标与底部陪伴语。
 */
import type { DueHomeDashboard } from '../../../api/home'

const PRENATAL_CARD_ICONS = ['👶', '🤰', '🌿'] as const

const DUE_COMFORT_LINES = [
  '每一周的准备，都是和宝宝悄悄靠近的一步。',
  '孕期不必事事完美，照顾好自己同样重要。',
  '你已经在做很棒的妈妈预备功课了。',
  '若感到不安，可以和产检医生聊聊，科学信息会帮你安心。',
  '见面之前，也请给自己留一点温柔与休息。',
] as const

export function resolvePrenatalCardIcon(index: number): string {
  return PRENATAL_CARD_ICONS[index % PRENATAL_CARD_ICONS.length]
}

/** 底部陪伴语（与出生后免责/心语区分） */
export function resolveDueComfortLine(dashboard: DueHomeDashboard): string {
  const week = dashboard.baby.pregnancyWeek ?? 20
  const seed = week + dashboard.baby.daysUntilDue
  return DUE_COMFORT_LINES[Math.abs(seed) % DUE_COMFORT_LINES.length]
}
