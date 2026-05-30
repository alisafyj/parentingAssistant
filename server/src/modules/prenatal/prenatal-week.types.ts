/**
 * 孕期周内容类型（内容包与 API 共用）。
 */
export interface PrenatalWeekSection {
  key: string;
  title: string;
  body: string;
}

export type PrenatalWeekRelatedActionType =
  | 'hospital_bag'
  | 'ai'
  | 'birth_transition'
  | 'prenatal_edu';

export interface PrenatalWeekRelatedAction {
  type: PrenatalWeekRelatedActionType;
  label: string;
  prompt?: string;
}

export interface PrenatalWeekItemRaw {
  pregnancyWeek: number;
  title?: string;
  babyChange: string;
  motherChange: string;
  prepareTask: string;
  safetyTip: string;
  visualHint?: string;
  sections?: PrenatalWeekSection[];
  relatedActions?: PrenatalWeekRelatedAction[];
  sourceName: string;
  sourceUrl?: string;
  reviewStatus: string;
  contentVersion?: string;
  sortOrder: number;
}

export interface PrenatalWeekDetailView {
  babyId: string;
  pregnancyWeek: number;
  title: string;
  visualHint: string | null;
  babyChange: string;
  motherChange: string;
  prepareTask: string;
  safetyTip: string;
  sections: PrenatalWeekSection[];
  relatedActions: PrenatalWeekRelatedAction[];
  sourceName: string;
  sourceUrl: string | null;
}
