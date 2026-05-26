/**
 * 内容包导入：按 code upsert 到 games / food_items。
 */
import * as path from 'path';
import { Repository } from 'typeorm';
import { ContentReviewStatus } from '../common/enums/content-review-status.enum';
import { Game } from '../modules/education/entities/game.entity';
import { GameStatus } from '../modules/education/enums/game-status.enum';
import { FoodItem } from '../modules/nutrition/entities/food-item.entity';
import { FoodItemStatus } from '../modules/nutrition/enums/food-item-status.enum';
import { resolveGameCoverForImport } from './game-media.util';
import type {
  ContentImportReport,
  FoodContentPackFile,
  GameContentPackFile,
  GameContentPackItem,
} from './types/content-pack.types';
import {
  validateFoodContentPack,
  validateGameContentPack,
} from './validate-content-pack.util';

const REPO_ROOT = path.join(__dirname, '../../..');

function resolveGameCoverImage(
  item: GameContentPackItem,
  repoRoot: string,
): string | null {
  const localCover = resolveGameCoverForImport(item.code, repoRoot);
  if (localCover) {
    return localCover;
  }
  if (
    item.coverImage?.startsWith('http://') ||
    item.coverImage?.startsWith('https://')
  ) {
    return item.coverImage;
  }
  return null;
}

function mergeReport(
  base: ContentImportReport,
  patch: Partial<ContentImportReport>,
): ContentImportReport {
  return {
    created: base.created + (patch.created ?? 0),
    updated: base.updated + (patch.updated ?? 0),
    skipped: base.skipped + (patch.skipped ?? 0),
    errors: [...base.errors, ...(patch.errors ?? [])],
  };
}

export async function importGameContentPack(
  gameRepo: Repository<Game>,
  rawPack: unknown,
  options: { dryRun: boolean },
): Promise<ContentImportReport> {
  const pack = validateGameContentPack(rawPack);
  let report: ContentImportReport = {
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  for (const item of pack.items) {
    if (item.reviewStatus !== ContentReviewStatus.APPROVED) {
      report = mergeReport(report, { skipped: 1 });
      continue;
    }
    try {
      const existing = await gameRepo.findOne({ where: { code: item.code } });
      const payload: Partial<Game> = {
        code: item.code,
        module: item.module,
        title: item.title,
        description: item.description,
        purpose: item.purpose,
        minAgeMonth: item.minAgeMonth,
        maxAgeMonth: item.maxAgeMonth,
        minAgeWeek: item.minAgeWeek,
        maxAgeWeek: item.maxAgeWeek,
        durationMin: item.durationMin,
        materials: item.materials ?? null,
        steps: item.steps ?? null,
        tips: item.tips ?? null,
        safetyTips: item.safetyTips ?? null,
        abilityTags: item.abilityTags ?? null,
        coverImage: resolveGameCoverImage(item, REPO_ROOT),
        videoUrl: item.videoUrl ?? null,
        galleryImages: item.galleryImages ?? null,
        source: item.source ?? item.sourceName ?? null,
        sourceName: item.sourceName ?? null,
        sourceUrl: item.sourceUrl ?? null,
        reviewStatus: item.reviewStatus,
        contentVersion: item.contentVersion,
        sortOrder: item.sortOrder ?? 0,
        status: GameStatus.PUBLISHED,
      };

      if (options.dryRun) {
        report = mergeReport(report, existing ? { updated: 1 } : { created: 1 });
        continue;
      }

      if (existing) {
        await gameRepo.save({ ...existing, ...payload });
        report = mergeReport(report, { updated: 1 });
      } else {
        await gameRepo.save(gameRepo.create(payload));
        report = mergeReport(report, { created: 1 });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      report = mergeReport(report, {
        errors: [`游戏 ${item.code}: ${message}`],
      });
    }
  }

  return report;
}

/** 无数据库 dry-run：仅校验内容包并统计可导入条数 */
export function dryRunGameContentPack(rawPack: unknown): ContentImportReport {
  const pack = validateGameContentPack(rawPack);
  let report: ContentImportReport = {
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  for (const item of pack.items) {
    if (item.reviewStatus !== ContentReviewStatus.APPROVED) {
      report = mergeReport(report, { skipped: 1 });
      continue;
    }
    report = mergeReport(report, { created: 1 });
  }

  return report;
}

/** 无数据库 dry-run：仅校验内容包并统计可导入条数 */
export function dryRunFoodContentPack(rawPack: unknown): ContentImportReport {
  const pack = validateFoodContentPack(rawPack);
  let report: ContentImportReport = {
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  for (const item of pack.items) {
    if (item.reviewStatus !== ContentReviewStatus.APPROVED) {
      report = mergeReport(report, { skipped: 1 });
      continue;
    }
    report = mergeReport(report, { created: 1 });
  }

  return report;
}

export async function importFoodContentPack(
  foodRepo: Repository<FoodItem>,
  rawPack: unknown,
  options: { dryRun: boolean },
): Promise<ContentImportReport> {
  const pack = validateFoodContentPack(rawPack);
  let report: ContentImportReport = {
    created: 0,
    updated: 0,
    skipped: 0,
    errors: [],
  };

  for (const item of pack.items) {
    if (item.reviewStatus !== ContentReviewStatus.APPROVED) {
      report = mergeReport(report, { skipped: 1 });
      continue;
    }
    try {
      const existing =
        (await foodRepo.findOne({ where: { code: item.code } })) ??
        (await foodRepo.findOne({ where: { name: item.name } }));

      const payload: Partial<FoodItem> = {
        code: item.code,
        name: item.name,
        category: item.category,
        minAgeMonth: item.minAgeMonth,
        maxAgeMonth: item.maxAgeMonth ?? null,
        stage: item.stage,
        allergenLevel: item.allergenLevel,
        introTip: item.introTip,
        nutritionNote: item.nutritionNote ?? null,
        prepareMethod: item.prepareMethod ?? null,
        firstTryAmount: item.firstTryAmount ?? null,
        avoidWhen: item.avoidWhen ?? null,
        safetyTips: item.safetyTips ?? null,
        sortOrder: item.sortOrder,
        imageUrl: item.imageUrl ?? null,
        sourceName: item.sourceName ?? null,
        sourceUrl: item.sourceUrl ?? null,
        reviewStatus: item.reviewStatus,
        contentVersion: item.contentVersion,
        status: FoodItemStatus.PUBLISHED,
      };

      if (options.dryRun) {
        report = mergeReport(report, existing ? { updated: 1 } : { created: 1 });
        continue;
      }

      if (existing) {
        await foodRepo.save({ ...existing, ...payload });
        report = mergeReport(report, { updated: 1 });
      } else {
        await foodRepo.save(foodRepo.create(payload));
        report = mergeReport(report, { created: 1 });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      report = mergeReport(report, {
        errors: [`食材 ${item.code}: ${message}`],
      });
    }
  }

  return report;
}

export type { GameContentPackFile, FoodContentPackFile };
