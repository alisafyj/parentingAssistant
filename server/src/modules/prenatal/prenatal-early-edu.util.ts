/**
 * 胎教内容包校验与视图转换。
 */
import type {
  PrenatalEduActivityRaw,
  PrenatalEduActivityType,
  PrenatalEduPlanView,
  PrenatalEduWeekItemRaw,
} from './prenatal-early-edu.types';

const DEFAULT_THEME_DESCRIPTION =
  '以下为胎教阅读建议，无需打卡；如有不适请立即停止并咨询医生。';

/** 内容包未标注 type 时，按 code/标题推断（兼容旧 JSON） */
export function inferPrenatalEduActivityType(
  activity: Pick<PrenatalEduActivityRaw, 'code' | 'title'>,
): PrenatalEduActivityType {
  const hay = `${activity.code} ${activity.title}`.toLowerCase();
  if (
    hay.includes('partner') ||
    hay.includes('伴侣') ||
    hay.includes('家人') ||
    hay.includes('爸爸')
  ) {
    return 'partner';
  }
  if (
    hay.includes('bag') ||
    hay.includes('ready') ||
    hay.includes('待产') ||
    hay.includes('整理') ||
    hay.includes('入院')
  ) {
    return 'prepare';
  }
  if (
    hay.includes('breath') ||
    hay.includes('呼吸') ||
    hay.includes('放松') ||
    hay.includes('冥想')
  ) {
    return 'mindfulness';
  }
  if (
    hay.includes('music') ||
    hay.includes('音乐') ||
    hay.includes('哼唱') ||
    hay.includes('摇篮')
  ) {
    return 'music';
  }
  if (
    hay.includes('read') ||
    hay.includes('talk') ||
    hay.includes('words') ||
    hay.includes('journal') ||
    hay.includes('朗读') ||
    hay.includes('说话') ||
    hay.includes('问候')
  ) {
    return 'language';
  }
  return 'interaction';
}

export function buildDefaultEduAiPrompt(
  pregnancyWeek: number,
  title: string,
): string {
  return `我想了解孕 ${pregnancyWeek} 周胎教活动「${title}」的做法与安全注意事项，请给科普参考。`;
}

function resolveActivityType(
  activity: PrenatalEduActivityRaw,
): PrenatalEduActivityType {
  return activity.type ?? inferPrenatalEduActivityType(activity);
}

function toActivityView(
  activity: PrenatalEduActivityRaw,
  pregnancyWeek: number,
  sourceName: string,
): PrenatalEduPlanView['activities'][number] {
  const type = resolveActivityType(activity);
  return {
    code: activity.code,
    type,
    title: activity.title,
    durationMin: activity.durationMin,
    steps: activity.steps,
    safetyNote: activity.safetyNote,
    sourceName,
    coverImage: activity.coverImage,
    aiPrompt:
      activity.aiPrompt?.trim() ||
      buildDefaultEduAiPrompt(pregnancyWeek, activity.title),
    partnerFriendly:
      activity.partnerFriendly ?? type === 'partner',
  };
}

export function assertApprovedEduWeekItem(item: PrenatalEduWeekItemRaw): void {
  if (item.reviewStatus !== 'approved') {
    throw new Error(`第 ${item.pregnancyWeek} 周胎教内容未审核通过`);
  }
  if (!item.activities?.length) {
    throw new Error(`第 ${item.pregnancyWeek} 周胎教活动为空`);
  }
}

export function toPrenatalEduPlanView(
  item: PrenatalEduWeekItemRaw,
): PrenatalEduPlanView {
  const themeDescription =
    item.themeDescription?.trim() ||
    `本周主题：${item.theme}。${DEFAULT_THEME_DESCRIPTION}`;

  return {
    pregnancyWeek: item.pregnancyWeek,
    theme: item.theme,
    themeDescription,
    activities: item.activities.map((activity) =>
      toActivityView(activity, item.pregnancyWeek, item.sourceName),
    ),
  };
}
