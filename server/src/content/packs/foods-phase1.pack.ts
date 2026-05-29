/**
 * Phase 1 辅食内容包：4-12 月常见食材 30 条。
 */
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { AllergenLevel } from '../../modules/nutrition/enums/allergen-level.enum';
import { FoodCategory } from '../../modules/nutrition/enums/food-category.enum';
import { FoodStage } from '../../modules/nutrition/enums/food-stage.enum';
import { foodImagePublicUrl } from '../food-media.util';
import type { FoodContentPackFile, FoodContentPackItem } from '../types/content-pack.types';

const VERSION = 'food-phase1';
const SOURCE = '中国居民膳食指南 / WHO Complementary Feeding';

const COMMON_SAFETY = [
  '不要强迫进食',
  '首次添加只尝试一种新食材',
  '出现皮疹、呕吐、腹泻等异常应暂停并咨询医生',
];

function food(
  code: string,
  name: string,
  category: FoodCategory,
  minAgeMonth: number,
  maxAgeMonth: number | null,
  stage: FoodStage,
  allergenLevel: AllergenLevel,
  introTip: string,
  sortOrder: number,
  extra?: Partial<FoodContentPackItem>,
): FoodContentPackItem {
  return {
    code,
    name,
    category,
    minAgeMonth,
    maxAgeMonth,
    stage,
    allergenLevel,
    introTip,
    sortOrder,
    imageUrl: foodImagePublicUrl(code, category),
    safetyTips: COMMON_SAFETY,
    sourceName: SOURCE,
    reviewStatus: ContentReviewStatus.APPROVED,
    contentVersion: VERSION,
    ...extra,
  };
}

export const FOOD_PHASE1_ITEMS: FoodContentPackItem[] = [
  food('food_iron_rice_cereal', '强化铁米粉', FoodCategory.GRAIN, 4, 12, FoodStage.PUREE, AllergenLevel.LOW, '从稀糊开始，少量尝试，连续观察 2-3 天。', 10, {
    nutritionNote: '强化铁米粉常作为初期辅食之一。',
    prepareMethod: '按说明用温水或母乳/配方奶调成细腻糊状。',
    firstTryAmount: '1-2 小勺',
  }),
  food('food_pumpkin_puree', '南瓜泥', FoodCategory.VEGETABLE, 5, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟压泥，可与米粉混合。', 20, {
    prepareMethod: '蒸熟后压成细腻泥状。',
    firstTryAmount: '1-2 小勺',
  }),
  food('food_carrot_puree', '胡萝卜泥', FoodCategory.VEGETABLE, 5, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸软后打泥，初次 1-2 勺。', 30),
  food('food_apple_puree', '苹果泥', FoodCategory.FRUIT, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸软后压泥，避免额外加糖。', 40),
  food('food_banana_puree', '香蕉泥', FoodCategory.FRUIT, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '熟香蕉压泥，观察便便变化。', 50),
  food('food_potato_puree', '土豆泥', FoodCategory.VEGETABLE, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟压泥后加温水调稀。', 60),
  food('food_broccoli_puree', '西兰花泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.SOFT_LUMPY, AllergenLevel.LOW, '取花冠蒸软打泥，观察胀气。', 70),
  food('food_chicken_puree', '鸡肉泥', FoodCategory.PROTEIN, 7, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '充分煮熟后打泥。', 80),
  food('food_egg_yolk_puree', '蛋黄泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '从少量开始，单独观察。', 90, {
    avoidWhen: ['家族有严重蛋类过敏史时可先咨询医生'],
  }),
  food('food_soft_noodle', '软烂面条', FoodCategory.GRAIN, 8, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '煮软剪碎后再喂。', 100),
  food('food_avocado_puree', '牛油果泥', FoodCategory.FRUIT, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '熟软牛油果压泥，少量尝试。', 110),
  food('food_tofu_crumb', '豆腐碎', FoodCategory.PROTEIN, 9, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '充分加热后压碎。', 120),
  food('food_pear_puree', '梨泥', FoodCategory.FRUIT, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸软后打泥，适合便秘时少量尝试。', 130),
  food('food_zucchini_puree', '西葫芦泥', FoodCategory.VEGETABLE, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸软打泥，质地细腻。', 140),
  food('food_spinach_puree', '菠菜泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '焯水后打泥，少量添加。', 150),
  food('food_oat_porridge', '燕麦糊', FoodCategory.GRAIN, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮软打糊，可与水果泥混合。', 160),
  food('food_blueberry_puree', '蓝莓泥', FoodCategory.FRUIT, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '压泥或整颗压碎，注意染色。', 170),
  food('food_salmon_puree', '三文鱼泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '蒸熟去刺打泥，首次少量。', 180),
  food('food_yogurt_plain', '原味酸奶', FoodCategory.DAIRY, 9, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '选择无添加糖原味酸奶，首次少量。', 190),
  food('food_cheese_soft', '软奶酪碎', FoodCategory.DAIRY, 10, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '压碎后与熟悉食物混合。', 200),
  food('food_green_pea_puree', '豌豆泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮熟去皮打泥。', 210),
  food('food_sweet_potato_puree', '红薯泥', FoodCategory.VEGETABLE, 5, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟压泥，自然甜味。', 220),
  food('food_cauliflower_puree', '花椰菜泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸软打泥，可与土豆混合。', 230),
  food('food_beef_puree', '牛肉泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '充分煮熟打泥，补铁来源之一。', 240),
  food('food_rice_porridge', '米粥', FoodCategory.GRAIN, 6, 12, FoodStage.SOFT_LUMPY, AllergenLevel.LOW, '煮烂成粥，可搭配蔬菜泥。', 250),
  food('food_peach_puree', '桃子泥', FoodCategory.FRUIT, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '去皮蒸软打泥。', 260),
  food('food_cucumber_stick', '黄瓜条', FoodCategory.VEGETABLE, 9, 12, FoodStage.FINGER_FOOD, AllergenLevel.LOW, '去皮切软条，需全程看护。', 270),
  food('food_bread_strip', '软面包条', FoodCategory.GRAIN, 9, 12, FoodStage.FINGER_FOOD, AllergenLevel.MEDIUM, '烤至软，撕成合适大小。', 280),
  food('food_lentil_puree', '扁豆泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮烂打泥，观察消化。', 290),
  food('food_prune_puree', '西梅泥', FoodCategory.FRUIT, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '少量尝试，观察排便。', 300),
];

export const FOOD_PHASE1_PACK: FoodContentPackFile = {
  version: '1',
  contentVersion: VERSION,
  items: FOOD_PHASE1_ITEMS,
};
