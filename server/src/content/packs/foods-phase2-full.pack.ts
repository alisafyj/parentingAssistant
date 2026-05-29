/**
 * Phase 2 完整辅食包：Phase 1（30）+ Phase 2 新增（50）= 80 条。
 */
import type { FoodContentPackFile } from '../types/content-pack.types';
import { FOOD_PHASE1_ITEMS } from './foods-phase1.pack';
import { FOOD_PHASE2_NEW_ITEMS } from './foods-phase2.pack';

export const FOOD_PHASE2_ITEMS = [...FOOD_PHASE1_ITEMS, ...FOOD_PHASE2_NEW_ITEMS];

export const FOOD_PHASE2_PACK: FoodContentPackFile = {
  version: '2',
  contentVersion: 'food-phase2',
  items: FOOD_PHASE2_ITEMS,
};
