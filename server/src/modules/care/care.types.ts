/**
 * 护理专题内容域类型（与 care-topics.phase1.json 对齐）
 */
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';

export type CareAudience = 'baby' | 'maternal';

export interface CareTopicSection {
  heading: string;
  body: string;
}

export interface CareTopicRaw {
  code: string;
  audience: CareAudience;
  category: string;
  title: string;
  summary: string;
  minWeek?: number;
  maxWeek?: number;
  minPregnancyWeek?: number;
  maxPregnancyWeek?: number;
  priority: number;
  sections: CareTopicSection[];
  safetyNotes: string[];
  disclaimer: string;
  coverImage?: string;
  illustrationImage?: string;
  mediaUrl?: string;
  relatedGameCodes?: string[];
  relatedAiPrompt?: string;
  reviewStatus: ContentReviewStatus | string;
  status: 'published' | 'archived' | 'draft';
}

export interface CareTopicsFile {
  contentVersion: string;
  categories: Record<CareAudience, Record<string, string>>;
  topics: CareTopicRaw[];
}

export interface CareTopicListItem {
  code: string;
  audience: CareAudience;
  category: string;
  categoryLabel: string;
  title: string;
  summary: string;
  weekLabel?: string;
  isWeeklyPick?: boolean;
}

export interface CareRelatedGame {
  code: string;
  id: string;
  title: string;
}

export interface CareTopicDetailView extends CareTopicListItem {
  sections: CareTopicSection[];
  safetyNotes: string[];
  disclaimer: string;
  coverImage?: string;
  illustrationImage?: string;
  relatedGames: CareRelatedGame[];
  relatedAiPrompt?: string;
}

export interface CareWeeklyTipView {
  code: string;
  title: string;
  summary: string;
  audience: CareAudience;
}
