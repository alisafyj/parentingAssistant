/**
 * 游戏插画媒体规则。
 *
 * 封面按能力五类分目录存放：client/src/assets/content/games/{abilityFolder}/{code}.jpg
 * CDN 公网路径：/assets/content/games/{abilityFolder}/{code}.jpg
 */
import * as fs from 'fs';
import * as path from 'path';
import { GameModule } from '../modules/education/enums/game-module.enum';
import type { GameContentPackItem } from './types/content-pack.types';

export const GAME_MEDIA_ASSET_ROOT = '/assets/content/games';
export const GAME_MEDIA_WORKSPACE_ROOT = 'client/src/assets/content/games';

/** abilityTags 中文标签 → 资源目录 key（与 games-by-ability-tags.json 一致） */
export const GAME_ABILITY_FOLDER_BY_TAG: Record<string, string> = {
  大运动: 'dayundong',
  精细运动: 'jingxiyundong',
  社交: 'shejiao',
  语言启蒙: 'yuyanqimeng',
  感官认知: 'ganguanrenzhi',
};

export const GAME_ABILITY_FOLDER_BY_MODULE: Record<GameModule, string> = {
  [GameModule.GROSS_MOTOR]: 'dayundong',
  [GameModule.FINE_MOTOR]: 'jingxiyundong',
  [GameModule.SOCIAL_EMOTIONAL]: 'shejiao',
  [GameModule.LANGUAGE]: 'yuyanqimeng',
  [GameModule.COGNITIVE]: 'ganguanrenzhi',
};

/** 扁平矢量育儿插画：弱化五官细节，降低 AI 面部畸变 */
export const GAME_ILLUSTRATION_STYLE_PROMPT = [
  'warm pastel flat vector illustration',
  'soft rounded shapes',
  'gentle Chinese parenting app style',
  'stylized cartoon characters not photorealistic',
  'simple dot eyes and minimal facial features',
  'faces in profile or three-quarter view avoid front close-up portrait',
  '0-12 month baby and caregiver interaction',
  'safe supervised indoor scene',
  'clean background',
  'no text',
  'no logo',
  'no medical device',
].join(', ');

export const GAME_ILLUSTRATION_NEGATIVE_PROMPT = [
  'photorealistic',
  'realistic portrait',
  'detailed facial features',
  'deformed face',
  'distorted face',
  'asymmetrical eyes',
  'misaligned facial features',
  'cross-eyed',
  'extra eyes',
  'melted face',
  'ugly face',
  'bad anatomy',
  'uncanny valley',
  'hyperrealistic skin',
  'unsafe baby posture',
  'baby alone on high furniture',
  'choking hazard',
  'small detachable parts',
  'watermark',
  'text',
  'logo',
  'hospital diagnosis scene',
].join(', ');

export interface GameIllustrationPrompt {
  code: string;
  title: string;
  module: GameContentPackItem['module'];
  outputFile: string;
  publicUrl: string;
  prompt: string;
  negativePrompt: string;
}

export function resolveGameAbilityFolderKey(item: {
  module?: GameModule;
  abilityTags?: string[];
}): string {
  const tag = item.abilityTags?.[0];
  if (tag && GAME_ABILITY_FOLDER_BY_TAG[tag]) {
    return GAME_ABILITY_FOLDER_BY_TAG[tag];
  }
  if (item.module && GAME_ABILITY_FOLDER_BY_MODULE[item.module]) {
    return GAME_ABILITY_FOLDER_BY_MODULE[item.module];
  }
  throw new Error(
    `无法解析游戏封面目录：module=${String(item.module)} tags=${String(item.abilityTags?.join(','))}`,
  );
}

export function gameCoverPublicUrl(
  code: string,
  abilityFolderKey: string,
): string {
  return `${GAME_MEDIA_ASSET_ROOT}/${abilityFolderKey}/${code}.jpg`;
}

export function gameCoverWorkspacePath(
  code: string,
  abilityFolderKey: string,
): string {
  return `${GAME_MEDIA_WORKSPACE_ROOT}/${abilityFolderKey}/${code}.jpg`;
}

/** 旧版占位：{code}/cover.png */
export function gameCoverLegacyPublicUrl(code: string): string {
  return `${GAME_MEDIA_ASSET_ROOT}/${code}/cover.png`;
}

export function gameCoverLegacyWorkspacePath(code: string): string {
  return `${GAME_MEDIA_WORKSPACE_ROOT}/${code}/cover.png`;
}

/** 占位图阶段：从现有模块插画复制，AI 成图后可覆盖同路径 */
export const GAME_MODULE_PLACEHOLDER_FILE: Record<GameModule, string> = {
  [GameModule.GROSS_MOTOR]: 'client/src/assets/earlyEdu/game_motor_active.png',
  [GameModule.FINE_MOTOR]: 'client/src/assets/earlyEdu/game_fine_motor_active.png',
  [GameModule.LANGUAGE]: 'client/src/assets/earlyEdu/game_language_active.png',
  [GameModule.COGNITIVE]: 'client/src/assets/earlyEdu/game_sensory_active.png',
  [GameModule.SOCIAL_EMOTIONAL]: 'client/src/assets/earlyEdu/game_social_active.png',
};

export function gameCoverAbsolutePath(
  repoRoot: string,
  code: string,
  abilityFolderKey: string,
): string {
  return path.join(repoRoot, gameCoverWorkspacePath(code, abilityFolderKey));
}

/** 优先新路径 {abilityFolder}/{code}.jpg，兼容旧版 {code}/cover.png */
export function resolveGameCoverForImport(
  item: Pick<GameContentPackItem, 'code' | 'module' | 'abilityTags'>,
  repoRoot: string,
): string | null {
  const folderKey = resolveGameAbilityFolderKey(item);
  if (fs.existsSync(gameCoverAbsolutePath(repoRoot, item.code, folderKey))) {
    return gameCoverPublicUrl(item.code, folderKey);
  }
  const legacyAbs = path.join(
    repoRoot,
    gameCoverLegacyWorkspacePath(item.code),
  );
  if (fs.existsSync(legacyAbs)) {
    return gameCoverLegacyPublicUrl(item.code);
  }
  return null;
}

/**
 * 导入用封面 URL：本地有文件时用本地推导路径；否则回退内容包 coverImage（CDN 公网路径）。
 * 便于删除 client 内 JPG 后仍可安全重复 import:games。
 */
export function resolveGameCoverImageForImport(
  item: Pick<GameContentPackItem, 'code' | 'module' | 'abilityTags' | 'coverImage'>,
  repoRoot: string,
): string | null {
  const localCover = resolveGameCoverForImport(item, repoRoot);
  if (localCover) {
    return localCover;
  }

  const fromPack = item.coverImage?.trim();
  if (!fromPack) {
    return null;
  }
  if (/^https?:\/\//i.test(fromPack)) {
    return fromPack;
  }

  const normalized = fromPack.startsWith('/') ? fromPack : `/${fromPack}`;
  if (isGameCoverPublicUrl(normalized)) {
    return normalized;
  }

  return null;
}

export function isGameCoverPublicUrl(url: string): boolean {
  if (!url.startsWith(`${GAME_MEDIA_ASSET_ROOT}/`)) {
    return false;
  }
  return (
    /\/assets\/content\/games\/[^/]+\/[^/]+\.jpg$/.test(url) ||
    url.endsWith('/cover.png')
  );
}

export function extractGameCodeFromCoverUrl(url: string): string | null {
  if (!isGameCoverPublicUrl(url)) {
    return null;
  }
  const jpgMatch = url.match(
    /\/assets\/content\/games\/[^/]+\/([^/]+)\.jpg$/,
  );
  if (jpgMatch?.[1]) {
    return jpgMatch[1];
  }
  const pngMatch = url.match(/\/assets\/content\/games\/([^/]+)\/cover\.png$/);
  return pngMatch?.[1] ?? null;
}

export function buildGameIllustrationPrompt(
  item: GameContentPackItem,
): GameIllustrationPrompt {
  const abilityFolderKey = resolveGameAbilityFolderKey(item);
  return {
    code: item.code,
    title: item.title,
    module: item.module,
    outputFile: gameCoverWorkspacePath(item.code, abilityFolderKey),
    publicUrl: gameCoverPublicUrl(item.code, abilityFolderKey),
    prompt: [
      GAME_ILLUSTRATION_STYLE_PROMPT,
      `activity title: ${item.title}`,
      `activity description: ${item.description}`,
      `development purpose: ${item.purpose}`,
      item.materials ? `safe props: ${item.materials}` : 'minimal safe baby toys',
      'composition: baby and caregiver both visible, caregiver hands nearby, medium shot not face close-up',
      'simple readable silhouettes, consistent character proportions',
      'aspect ratio 1:1, app card cover, centered subject',
    ].join('. '),
    negativePrompt: GAME_ILLUSTRATION_NEGATIVE_PROMPT,
  };
}
