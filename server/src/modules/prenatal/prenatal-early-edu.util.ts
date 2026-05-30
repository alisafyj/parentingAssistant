/**
 * 胎教内容包校验与视图转换。
 */
import type {
  PrenatalEduPlanView,
  PrenatalEduWeekItemRaw,
} from './prenatal-early-edu.types';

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
  return {
    pregnancyWeek: item.pregnancyWeek,
    theme: item.theme,
    activities: item.activities.map((activity) => ({
      code: activity.code,
      title: activity.title,
      durationMin: activity.durationMin,
      steps: activity.steps,
      safetyNote: activity.safetyNote,
      sourceName: item.sourceName,
      coverImage: activity.coverImage,
    })),
  };
}
