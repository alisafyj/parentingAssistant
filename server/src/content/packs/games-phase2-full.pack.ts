/**
 * Phase 2 完整游戏包：Phase 1（50）+ Phase 2 新增（100）= 150 条。
 */
import type { GameContentPackFile } from '../types/content-pack.types';
import { GAME_PHASE1_ITEMS } from './games-phase1.pack';
import { GAME_PHASE2_NEW_ITEMS } from './games-phase2.pack';

export const GAME_PHASE2_ITEMS = [...GAME_PHASE1_ITEMS, ...GAME_PHASE2_NEW_ITEMS];

export const GAME_PHASE2_PACK: GameContentPackFile = {
  version: '2',
  contentVersion: 'game-phase2',
  items: GAME_PHASE2_ITEMS,
};
