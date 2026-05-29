/**
 * 辅食插画媒体规则。
 *
 * 封面按分类分目录：client/src/assets/content/foods/{category}/{code}.jpg
 * CDN 公网路径：/assets/content/foods/{category}/{code}.jpg
 */
import * as fs from 'fs';
import * as path from 'path';
import { FoodCategory } from '../modules/nutrition/enums/food-category.enum';
import type { FoodContentPackItem } from './types/content-pack.types';

export const FOOD_MEDIA_ASSET_ROOT = '/assets/content/foods';
export const FOOD_MEDIA_WORKSPACE_ROOT = 'client/src/assets/content/foods';

/** 与 FoodCategory 枚举值一致 */
export const FOOD_CATEGORY_FOLDER_KEYS: FoodCategory[] = [
  FoodCategory.GRAIN,
  FoodCategory.VEGETABLE,
  FoodCategory.FRUIT,
  FoodCategory.PROTEIN,
  FoodCategory.DAIRY,
];

export const FOOD_ILLUSTRATION_STYLE_PROMPT = [
  'warm pastel vector illustration',
  'soft rounded shapes',
  'gentle Chinese parenting app style',
  'single baby-friendly food ingredient as mash or soft pieces in a small bowl',
  'clean light background',
  'no text',
  'no logo',
  'no medical scene',
  'no raw unsafe presentation',
].join(', ');

export const FOOD_ILLUSTRATION_NEGATIVE_PROMPT = [
  'photorealistic',
  'whole nuts',
  'choking hazard size pieces',
  'honey for infant',
  'raw meat',
  'watermark',
  'text',
  'logo',
  'hospital',
].join(', ');

export interface FoodIllustrationPrompt {
  code: string;
  name: string;
  category: FoodCategory;
  outputFile: string;
  publicUrl: string;
  prompt: string;
  negativePrompt: string;
}

export function resolveFoodCategoryFolderKey(
  category: FoodCategory | string,
): string {
  const key = String(category).trim();
  if (FOOD_CATEGORY_FOLDER_KEYS.includes(key as FoodCategory)) {
    return key;
  }
  throw new Error(`未知辅食分类目录：${category}`);
}

export function foodImagePublicUrl(
  code: string,
  category: FoodCategory | string,
): string {
  const folderKey = resolveFoodCategoryFolderKey(category);
  return `${FOOD_MEDIA_ASSET_ROOT}/${folderKey}/${code}.jpg`;
}

export function foodImageWorkspacePath(
  code: string,
  category: FoodCategory | string,
): string {
  const folderKey = resolveFoodCategoryFolderKey(category);
  return `${FOOD_MEDIA_WORKSPACE_ROOT}/${folderKey}/${code}.jpg`;
}

/** 旧版扁平路径：foods/{code}.png */
export function foodImageLegacyPublicUrl(code: string): string {
  return `${FOOD_MEDIA_ASSET_ROOT}/${code}.png`;
}

export function foodImageLegacyWorkspacePath(code: string): string {
  return `${FOOD_MEDIA_WORKSPACE_ROOT}/${code}.png`;
}

export function foodImageAbsolutePath(
  repoRoot: string,
  code: string,
  category: FoodCategory | string,
): string {
  return path.join(repoRoot, foodImageWorkspacePath(code, category));
}

/** 优先 {category}/{code}.jpg，兼容旧版 {code}.png */
export function resolveFoodImageFromDisk(
  item: Pick<FoodContentPackItem, 'code' | 'category'>,
  repoRoot: string,
): string | null {
  const category = resolveFoodCategoryFolderKey(item.category);
  if (fs.existsSync(foodImageAbsolutePath(repoRoot, item.code, category))) {
    return foodImagePublicUrl(item.code, category);
  }
  const legacyAbs = path.join(repoRoot, foodImageLegacyWorkspacePath(item.code));
  if (fs.existsSync(legacyAbs)) {
    return foodImageLegacyPublicUrl(item.code);
  }
  return null;
}

export function isFoodImagePublicUrl(url: string): boolean {
  const normalized = url.startsWith('/') ? url : `/${url}`;
  if (!normalized.startsWith(`${FOOD_MEDIA_ASSET_ROOT}/`)) {
    return false;
  }
  return FOOD_CATEGORY_FOLDER_KEYS.some((folder) =>
    normalized.includes(`/${folder}/food_`),
  );
}

/**
 * 导入用 imageUrl：本地有文件用推导路径；否则回退内容包 imageUrl（CDN 公网路径）。
 */
export function resolveFoodImageForImport(
  item: Pick<FoodContentPackItem, 'code' | 'category' | 'imageUrl'>,
  repoRoot: string,
): string | null {
  const local = resolveFoodImageFromDisk(item, repoRoot);
  if (local) {
    return local;
  }

  const fromPack = item.imageUrl?.trim();
  if (!fromPack) {
    return null;
  }
  if (/^https?:\/\//i.test(fromPack)) {
    return fromPack;
  }

  const normalized = fromPack.startsWith('/') ? fromPack : `/${fromPack}`;
  if (isFoodImagePublicUrl(normalized) || normalized.endsWith('.jpg')) {
    return normalized;
  }

  return foodImagePublicUrl(item.code, item.category);
}

export function buildFoodIllustrationPrompt(
  item: FoodContentPackItem,
): FoodIllustrationPrompt {
  const category = resolveFoodCategoryFolderKey(item.category);
  return {
    code: item.code,
    name: item.name,
    category: item.category,
    outputFile: foodImageWorkspacePath(item.code, category),
    publicUrl: foodImagePublicUrl(item.code, category),
    prompt: [
      FOOD_ILLUSTRATION_STYLE_PROMPT,
      `food name: ${item.name}`,
      `food category: ${item.category}`,
      `texture: ${item.stage}`,
      `presentation: safe mashed baby food portion`,
      'aspect ratio 1:1, app list thumbnail, centered subject',
    ].join('. '),
    negativePrompt: FOOD_ILLUSTRATION_NEGATIVE_PROMPT,
  };
}
