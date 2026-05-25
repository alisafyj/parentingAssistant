/**
 * P1-A 辅食食物库种子数据。
 *
 * 先覆盖 4-12 月常见低/中敏食材，保证本周辅食计划和食物库可直接联调。
 */
import { AllergenLevel } from '../enums/allergen-level.enum';
import { FoodCategory } from '../enums/food-category.enum';
import { FoodItemStatus } from '../enums/food-item-status.enum';
import { FoodStage } from '../enums/food-stage.enum';

export interface FoodItemSeedRow {
  name: string;
  category: FoodCategory;
  minAgeMonth: number;
  maxAgeMonth?: number | null;
  stage: FoodStage;
  allergenLevel: AllergenLevel;
  introTip: string;
  sortOrder: number;
}

export const FOOD_ITEM_SEED_STATUS = FoodItemStatus.PUBLISHED;

export const FOOD_ITEM_SEED_ROWS: FoodItemSeedRow[] = [
  {
    name: '强化铁米粉',
    category: FoodCategory.GRAIN,
    minAgeMonth: 4,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '从稀糊开始，少量尝试，保持质地细腻。',
    sortOrder: 10,
  },
  {
    name: '南瓜泥',
    category: FoodCategory.VEGETABLE,
    minAgeMonth: 5,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '蒸熟压泥，可与米粉混合，连续观察 2-3 天。',
    sortOrder: 20,
  },
  {
    name: '胡萝卜泥',
    category: FoodCategory.VEGETABLE,
    minAgeMonth: 5,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '蒸软后打成细泥，初次尝试控制在 1-2 勺。',
    sortOrder: 30,
  },
  {
    name: '苹果泥',
    category: FoodCategory.FRUIT,
    minAgeMonth: 6,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '蒸软后压泥，避免额外加糖。',
    sortOrder: 40,
  },
  {
    name: '香蕉泥',
    category: FoodCategory.FRUIT,
    minAgeMonth: 6,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '熟香蕉压成泥，少量添加，观察便便变化。',
    sortOrder: 50,
  },
  {
    name: '土豆泥',
    category: FoodCategory.VEGETABLE,
    minAgeMonth: 6,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '蒸熟压泥后加温水调稀，避免过干噎住。',
    sortOrder: 60,
  },
  {
    name: '西兰花泥',
    category: FoodCategory.VEGETABLE,
    minAgeMonth: 7,
    maxAgeMonth: 12,
    stage: FoodStage.SOFT_LUMPY,
    allergenLevel: AllergenLevel.LOW,
    introTip: '取花冠蒸软打泥，少量尝试，观察胀气情况。',
    sortOrder: 70,
  },
  {
    name: '鸡肉泥',
    category: FoodCategory.PROTEIN,
    minAgeMonth: 7,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.MEDIUM,
    introTip: '充分煮熟后打泥，可与熟悉的蔬菜泥混合。',
    sortOrder: 80,
  },
  {
    name: '蛋黄泥',
    category: FoodCategory.PROTEIN,
    minAgeMonth: 8,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.MEDIUM,
    introTip: '从少量开始，单独观察，出现不适及时停止并咨询医生。',
    sortOrder: 90,
  },
  {
    name: '软烂面条',
    category: FoodCategory.GRAIN,
    minAgeMonth: 8,
    maxAgeMonth: 12,
    stage: FoodStage.SOFT_LUMPY,
    allergenLevel: AllergenLevel.MEDIUM,
    introTip: '煮到软烂并剪碎，确认宝宝能处理小颗粒后再增加量。',
    sortOrder: 100,
  },
  {
    name: '牛油果泥',
    category: FoodCategory.FRUIT,
    minAgeMonth: 8,
    maxAgeMonth: 12,
    stage: FoodStage.PUREE,
    allergenLevel: AllergenLevel.LOW,
    introTip: '选择熟软牛油果压泥，少量尝试，避免一次过量。',
    sortOrder: 110,
  },
  {
    name: '豆腐碎',
    category: FoodCategory.PROTEIN,
    minAgeMonth: 9,
    maxAgeMonth: 12,
    stage: FoodStage.SOFT_LUMPY,
    allergenLevel: AllergenLevel.MEDIUM,
    introTip: '充分加热后压碎，首次尝试需单独观察。',
    sortOrder: 120,
  },
];
