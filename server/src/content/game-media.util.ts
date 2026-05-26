/**
 * 游戏插画媒体规则。
 *
 * 这里不直接生成图片，而是统一「生成提示词、文件命名、数据库 URL」三件事，
 * 确保 AI 生成后的图片能按 code 批量落库。
 */
import * as fs from 'fs';
import * as path from 'path';
import { GameModule } from '../modules/education/enums/game-module.enum';
import type { GameContentPackItem } from './types/content-pack.types';

export const GAME_MEDIA_ASSET_ROOT = '/assets/content/games';
export const GAME_MEDIA_WORKSPACE_ROOT = 'client/src/assets/content/games';

export const GAME_ILLUSTRATION_STYLE_PROMPT = [
  'warm pastel vector illustration',
  'soft rounded shapes',
  'gentle Chinese parenting app style',
  '0-12 month baby and caregiver interaction',
  'safe supervised indoor scene',
  'clean background',
  'no text',
  'no logo',
  'no medical device',
].join(', ');

export const GAME_ILLUSTRATION_NEGATIVE_PROMPT = [
  'photorealistic',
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

export function gameCoverPublicUrl(code: string): string {
  return `${GAME_MEDIA_ASSET_ROOT}/${code}/cover.png`;
}

export function gameCoverWorkspacePath(code: string): string {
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

export function gameCoverAbsolutePath(repoRoot: string, code: string): string {
  return path.join(repoRoot, gameCoverWorkspacePath(code));
}

/** 仅当本地 cover.png 已存在时才写入 coverImage，避免小程序请求 404/500 */
export function resolveGameCoverForImport(
  code: string,
  repoRoot: string,
): string | null {
  if (!fs.existsSync(gameCoverAbsolutePath(repoRoot, code))) {
    return null;
  }
  return gameCoverPublicUrl(code);
}

export function isGameCoverPublicUrl(url: string): boolean {
  return url.startsWith(`${GAME_MEDIA_ASSET_ROOT}/`) && url.endsWith('/cover.png');
}

export function extractGameCodeFromCoverUrl(url: string): string | null {
  if (!isGameCoverPublicUrl(url)) {
    return null;
  }
  const match = url.match(/\/assets\/content\/games\/([^/]+)\/cover\.png$/);
  return match?.[1] ?? null;
}

export function buildGameIllustrationPrompt(
  item: GameContentPackItem,
): GameIllustrationPrompt {
  return {
    code: item.code,
    title: item.title,
    module: item.module,
    outputFile: gameCoverWorkspacePath(item.code),
    publicUrl: gameCoverPublicUrl(item.code),
    prompt: [
      GAME_ILLUSTRATION_STYLE_PROMPT,
      `activity title: ${item.title}`,
      `activity description: ${item.description}`,
      `development purpose: ${item.purpose}`,
      item.materials ? `safe props: ${item.materials}` : 'minimal safe baby toys',
      'composition: baby and caregiver are both visible, caregiver hands nearby for supervision',
      'aspect ratio 1:1, app card cover, centered subject',
    ].join('. '),
    negativePrompt: GAME_ILLUSTRATION_NEGATIVE_PROMPT,
  };
}
