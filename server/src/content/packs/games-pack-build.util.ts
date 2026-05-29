/**
 * 游戏内容包条目构建（Phase 1/2 共用）。
 */
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { GameModule } from '../../modules/education/enums/game-module.enum';
import {
  gameCoverPublicUrl,
  resolveGameAbilityFolderKey,
} from '../game-media.util';
import type { GameContentPackItem } from '../types/content-pack.types';

export interface GameDraft {
  slug: string;
  title: string;
  description: string;
  purpose: string;
  minAgeWeek: number;
  maxAgeWeek: number;
  minAgeMonth: number;
  maxAgeMonth: number;
  durationMin: number;
  materials?: string;
  tips?: string;
  tags: string[];
}

export const MODULE_PREFIX: Record<GameModule, string> = {
  [GameModule.GROSS_MOTOR]: 'gross',
  [GameModule.FINE_MOTOR]: 'fine',
  [GameModule.LANGUAGE]: 'lang',
  [GameModule.COGNITIVE]: 'cog',
  [GameModule.SOCIAL_EMOTIONAL]: 'social',
};

export function buildGameItem(
  module: GameModule,
  draft: GameDraft,
  sortOrder: number,
  contentVersion: string,
  sourceName: string,
): GameContentPackItem {
  const code = `${MODULE_PREFIX[module]}_${draft.slug}_w${String(draft.minAgeWeek).padStart(3, '0')}_w${String(draft.maxAgeWeek).padStart(3, '0')}`;
  return {
    code,
    module,
    title: draft.title,
    description: draft.description,
    purpose: draft.purpose,
    minAgeWeek: draft.minAgeWeek,
    maxAgeWeek: draft.maxAgeWeek,
    minAgeMonth: draft.minAgeMonth,
    maxAgeMonth: draft.maxAgeMonth,
    durationMin: draft.durationMin,
    materials: draft.materials,
    steps: [
      { title: '准备', desc: '选择宝宝清醒、状态稳定的时间，准备好软垫与道具。' },
      { title: '互动', desc: draft.description },
      { title: '结束', desc: '宝宝出现烦躁、困倦或不适时立即停止。' },
    ],
    tips: draft.tips ?? '以下为育儿科普参考，不能替代医生诊断。',
    safetyTips: ['全程看护', '避免强迫', '不适即停'],
    abilityTags: draft.tags,
    coverImage: gameCoverPublicUrl(
      code,
      resolveGameAbilityFolderKey({ module, abilityTags: draft.tags }),
    ),
    sourceName,
    reviewStatus: ContentReviewStatus.APPROVED,
    contentVersion,
    sortOrder,
  };
}

export function buildModuleGames(
  module: GameModule,
  drafts: GameDraft[],
  baseOrder: number,
  contentVersion: string,
  sourceName: string,
): GameContentPackItem[] {
  return drafts.map((draft, index) =>
    buildGameItem(module, draft, baseOrder + index * 10, contentVersion, sourceName),
  );
}
