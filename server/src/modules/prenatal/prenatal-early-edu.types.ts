/**
 * 胎教内容包类型（server/content/prenatal/prenatal-early-edu.by-week.json）。
 */
export type PrenatalEduActivityType =
  | 'music'
  | 'language'
  | 'interaction'
  | 'mindfulness'
  | 'prepare'
  | 'partner';

export interface PrenatalEduActivityRaw {
  code: string;
  type?: PrenatalEduActivityType;
  title: string;
  durationMin: number;
  steps: string[];
  safetyNote: string;
  coverImage?: string;
  aiPrompt?: string;
  partnerFriendly?: boolean;
}

export interface PrenatalEduWeekItemRaw {
  pregnancyWeek: number;
  theme: string;
  themeDescription?: string;
  activities: PrenatalEduActivityRaw[];
  sourceName: string;
  sourceUrl?: string;
  reviewStatus: string;
}

export interface PrenatalEduActivityView {
  code: string;
  type: PrenatalEduActivityType;
  title: string;
  durationMin: number;
  steps: string[];
  safetyNote: string;
  sourceName: string;
  coverImage?: string;
  aiPrompt: string;
  partnerFriendly: boolean;
}

export interface PrenatalEduPlanView {
  pregnancyWeek: number;
  theme: string;
  themeDescription: string;
  activities: PrenatalEduActivityView[];
}

export interface PrenatalEduActivityDetailView extends PrenatalEduActivityView {
  pregnancyWeek: number;
  theme: string;
  themeDescription: string;
  sourceUrl?: string;
}

export interface PrenatalEduSummaryView {
  pregnancyWeek: number;
  theme: string;
  themeDescription: string;
  activityCount: number;
}

export interface PrenatalEarlyEduFile {
  version: string;
  contentVersion: string;
  defaultSourceName: string;
  items: PrenatalEduWeekItemRaw[];
}
