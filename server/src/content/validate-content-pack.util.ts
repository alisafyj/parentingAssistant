/**
 * 内容包字段校验（导入前）。
 */
import { ContentReviewStatus } from '../common/enums/content-review-status.enum';
import { GameModule } from '../modules/education/enums/game-module.enum';
import { AllergenLevel } from '../modules/nutrition/enums/allergen-level.enum';
import { FoodCategory } from '../modules/nutrition/enums/food-category.enum';
import { FoodStage } from '../modules/nutrition/enums/food-stage.enum';
import type {
  FoodContentPackFile,
  FoodContentPackItem,
  GameContentPackFile,
  GameContentPackItem,
} from './types/content-pack.types';

const GAME_MODULES = new Set(Object.values(GameModule));
const FOOD_CATEGORIES = new Set(Object.values(FoodCategory));
const FOOD_STAGES = new Set(Object.values(FoodStage));
const ALLERGEN_LEVELS = new Set(Object.values(AllergenLevel));
const REVIEW_STATUSES = new Set(Object.values(ContentReviewStatus));

function assertString(value: unknown, field: string, index: number): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`第 ${index + 1} 条：${field} 不能为空`);
  }
  return value.trim();
}

export function validateGamePackItem(
  raw: unknown,
  index: number,
): GameContentPackItem {
  const item = raw as Record<string, unknown>;
  const code = assertString(item.code, 'code', index);
  const module = item.module as GameModule;
  if (!GAME_MODULES.has(module)) {
    throw new Error(`第 ${index + 1} 条：module 无效`);
  }
  const reviewStatus = item.reviewStatus as ContentReviewStatus;
  if (!REVIEW_STATUSES.has(reviewStatus)) {
    throw new Error(`第 ${index + 1} 条：reviewStatus 无效`);
  }
  const minAgeWeek = Number(item.minAgeWeek);
  const maxAgeWeek = Number(item.maxAgeWeek);
  if (Number.isNaN(minAgeWeek) || Number.isNaN(maxAgeWeek) || minAgeWeek > maxAgeWeek) {
    throw new Error(`第 ${index + 1} 条：周龄范围无效`);
  }
  return {
    code,
    title: assertString(item.title, 'title', index),
    module,
    description: assertString(item.description, 'description', index),
    purpose: assertString(item.purpose, 'purpose', index),
    minAgeWeek,
    maxAgeWeek,
    minAgeMonth: Number(item.minAgeMonth) || 0,
    maxAgeMonth: Number(item.maxAgeMonth) || 12,
    durationMin: Number(item.durationMin) || 5,
    materials: typeof item.materials === 'string' ? item.materials : undefined,
    steps: Array.isArray(item.steps) ? (item.steps as GameContentPackItem['steps']) : undefined,
    tips: typeof item.tips === 'string' ? item.tips : undefined,
    safetyTips: Array.isArray(item.safetyTips)
      ? (item.safetyTips as string[])
      : undefined,
    abilityTags: Array.isArray(item.abilityTags)
      ? (item.abilityTags as string[])
      : undefined,
    coverImage: typeof item.coverImage === 'string' ? item.coverImage : undefined,
    videoUrl: typeof item.videoUrl === 'string' ? item.videoUrl : undefined,
    galleryImages: Array.isArray(item.galleryImages)
      ? (item.galleryImages as string[])
      : undefined,
    sourceName: typeof item.sourceName === 'string' ? item.sourceName : undefined,
    sourceUrl: typeof item.sourceUrl === 'string' ? item.sourceUrl : undefined,
    source: typeof item.source === 'string' ? item.source : undefined,
    reviewStatus,
    contentVersion: assertString(item.contentVersion, 'contentVersion', index),
    sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : index * 10,
  };
}

export function validateGameContentPack(raw: unknown): GameContentPackFile {
  const pack = raw as GameContentPackFile;
  if (!pack || !Array.isArray(pack.items)) {
    throw new Error('游戏内容包格式错误：缺少 items 数组');
  }
  return {
    version: pack.version ?? '1',
    contentVersion: pack.contentVersion ?? 'game-phase1',
    items: pack.items.map((item, index) => validateGamePackItem(item, index)),
  };
}

export function validateFoodPackItem(
  raw: unknown,
  index: number,
): FoodContentPackItem {
  const item = raw as Record<string, unknown>;
  const category = item.category as FoodCategory;
  const stage = item.stage as FoodStage;
  const allergenLevel = item.allergenLevel as AllergenLevel;
  const reviewStatus = item.reviewStatus as ContentReviewStatus;
  if (!FOOD_CATEGORIES.has(category)) {
    throw new Error(`第 ${index + 1} 条：category 无效`);
  }
  if (!FOOD_STAGES.has(stage)) {
    throw new Error(`第 ${index + 1} 条：stage 无效`);
  }
  if (!ALLERGEN_LEVELS.has(allergenLevel)) {
    throw new Error(`第 ${index + 1} 条：allergenLevel 无效`);
  }
  if (!REVIEW_STATUSES.has(reviewStatus)) {
    throw new Error(`第 ${index + 1} 条：reviewStatus 无效`);
  }
  return {
    code: assertString(item.code, 'code', index),
    name: assertString(item.name, 'name', index),
    category,
    minAgeMonth: Number(item.minAgeMonth) || 4,
    maxAgeMonth:
      item.maxAgeMonth === null || item.maxAgeMonth === undefined
        ? null
        : Number(item.maxAgeMonth),
    stage,
    allergenLevel,
    introTip: assertString(item.introTip, 'introTip', index),
    nutritionNote:
      typeof item.nutritionNote === 'string' ? item.nutritionNote : undefined,
    prepareMethod:
      typeof item.prepareMethod === 'string' ? item.prepareMethod : undefined,
    firstTryAmount:
      typeof item.firstTryAmount === 'string' ? item.firstTryAmount : undefined,
    avoidWhen: Array.isArray(item.avoidWhen)
      ? (item.avoidWhen as string[])
      : undefined,
    safetyTips: Array.isArray(item.safetyTips)
      ? (item.safetyTips as string[])
      : undefined,
    sortOrder: Number(item.sortOrder) || (index + 1) * 10,
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
    sourceName: typeof item.sourceName === 'string' ? item.sourceName : undefined,
    sourceUrl: typeof item.sourceUrl === 'string' ? item.sourceUrl : undefined,
    reviewStatus,
    contentVersion: assertString(item.contentVersion, 'contentVersion', index),
  };
}

export function validateFoodContentPack(raw: unknown): FoodContentPackFile {
  const pack = raw as FoodContentPackFile;
  if (!pack || !Array.isArray(pack.items)) {
    throw new Error('辅食内容包格式错误：缺少 items 数组');
  }
  return {
    version: pack.version ?? '1',
    contentVersion: pack.contentVersion ?? 'food-phase1',
    items: pack.items.map((item, index) => validateFoodPackItem(item, index)),
  };
}
