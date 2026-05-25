/**
 * 内容包 JSON 结构类型（游戏库 / 辅食库导入）。
 */
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { GameModule } from '../../modules/education/enums/game-module.enum';
import { AllergenLevel } from '../../modules/nutrition/enums/allergen-level.enum';
import { FoodCategory } from '../../modules/nutrition/enums/food-category.enum';
import { FoodStage } from '../../modules/nutrition/enums/food-stage.enum';

export interface GameContentPackItem {
  code: string;
  title: string;
  module: GameModule;
  description: string;
  purpose: string;
  minAgeWeek: number;
  maxAgeWeek: number;
  minAgeMonth: number;
  maxAgeMonth: number;
  durationMin: number;
  materials?: string;
  steps?: Array<{ title: string; desc: string }>;
  tips?: string;
  safetyTips?: string[];
  abilityTags?: string[];
  coverImage?: string;
  videoUrl?: string;
  galleryImages?: string[];
  sourceName?: string;
  sourceUrl?: string;
  source?: string;
  reviewStatus: ContentReviewStatus;
  contentVersion: string;
  sortOrder?: number;
}

export interface GameContentPackFile {
  version: string;
  contentVersion: string;
  items: GameContentPackItem[];
}

export interface FoodContentPackItem {
  code: string;
  name: string;
  category: FoodCategory;
  minAgeMonth: number;
  maxAgeMonth?: number | null;
  stage: FoodStage;
  allergenLevel: AllergenLevel;
  introTip: string;
  nutritionNote?: string;
  prepareMethod?: string;
  firstTryAmount?: string;
  avoidWhen?: string[];
  safetyTips?: string[];
  sortOrder: number;
  imageUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  reviewStatus: ContentReviewStatus;
  contentVersion: string;
}

export interface FoodContentPackFile {
  version: string;
  contentVersion: string;
  items: FoodContentPackItem[];
}

export interface ContentImportReport {
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}
