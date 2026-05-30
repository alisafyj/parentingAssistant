/**
 * 胎教内容包类型（server/content/prenatal/prenatal-early-edu.by-week.json）。
 */
export interface PrenatalEduActivityRaw {
  code: string;
  title: string;
  durationMin: number;
  steps: string[];
  safetyNote: string;
  coverImage?: string;
}

export interface PrenatalEduWeekItemRaw {
  pregnancyWeek: number;
  theme: string;
  activities: PrenatalEduActivityRaw[];
  sourceName: string;
  sourceUrl?: string;
  reviewStatus: string;
}

export interface PrenatalEduPlanView {
  pregnancyWeek: number;
  theme: string;
  activities: Array<{
    code: string;
    title: string;
    durationMin: number;
    steps: string[];
    safetyNote: string;
    sourceName: string;
    coverImage?: string;
  }>;
}

export interface PrenatalEarlyEduFile {
  version: string;
  contentVersion: string;
  defaultSourceName: string;
  items: PrenatalEduWeekItemRaw[];
}
