/**
 * 孕期周内容规范化：兼容旧 JSON，补全 sections / relatedActions。
 */
import type {
  PrenatalWeekDetailView,
  PrenatalWeekItemRaw,
  PrenatalWeekRelatedAction,
  PrenatalWeekSection,
} from './prenatal-week.types';

export function assertApprovedWeekItem(item: PrenatalWeekItemRaw): void {
  if (item.reviewStatus !== 'approved') {
    throw new Error(`第 ${item.pregnancyWeek} 周内容未审核通过`);
  }
}

export function buildWeekSections(item: PrenatalWeekItemRaw): PrenatalWeekSection[] {
  if (item.sections?.length) {
    return item.sections;
  }
  return [
    { key: 'baby', title: '宝宝这周', body: item.babyChange },
    { key: 'mother', title: '妈妈感受', body: item.motherChange },
    { key: 'prepare', title: '本周准备', body: item.prepareTask },
  ];
}

export function buildDefaultRelatedActions(
  item: PrenatalWeekItemRaw,
): PrenatalWeekRelatedAction[] {
  if (item.relatedActions?.length) {
    return item.relatedActions;
  }
  return [
    { type: 'prenatal_edu', label: '本周胎教' },
    { type: 'hospital_bag', label: '查看待产包' },
    {
      type: 'ai',
      label: '问 AI：本周要注意什么',
      prompt: `我怀孕第 ${item.pregnancyWeek} 周，本周有哪些需要特别注意的孕期科普问题？`,
    },
  ];
}

export function toPrenatalWeekDetailView(
  babyId: string,
  item: PrenatalWeekItemRaw,
): PrenatalWeekDetailView {
  return {
    babyId,
    pregnancyWeek: item.pregnancyWeek,
    title: item.title ?? `第 ${item.pregnancyWeek} 周`,
    visualHint: item.visualHint ?? null,
    babyChange: item.babyChange,
    motherChange: item.motherChange,
    prepareTask: item.prepareTask,
    safetyTip: item.safetyTip,
    sections: buildWeekSections(item),
    relatedActions: buildDefaultRelatedActions(item),
    sourceName: item.sourceName,
    sourceUrl: item.sourceUrl ?? null,
  };
}
