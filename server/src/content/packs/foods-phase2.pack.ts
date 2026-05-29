/**
 * Phase 2 新增辅食：4-12 月，50 条（与 Phase 1 合并后共 80 条）。
 */
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { AllergenLevel } from '../../modules/nutrition/enums/allergen-level.enum';
import { FoodCategory } from '../../modules/nutrition/enums/food-category.enum';
import { FoodStage } from '../../modules/nutrition/enums/food-stage.enum';
import { foodImagePublicUrl } from '../food-media.util';
import type { FoodContentPackFile, FoodContentPackItem } from '../types/content-pack.types';

const VERSION = 'food-phase2';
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

export const FOOD_PHASE2_NEW_ITEMS: FoodContentPackItem[] = [
  food('food_winter_melon_puree', '冬瓜泥', FoodCategory.VEGETABLE, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '去皮蒸软打泥，清淡易消化。', 310, { prepareMethod: '去皮去籽蒸熟打泥。', firstTryAmount: '1-2 小勺' }),
  food('food_cabbage_puree', '包菜泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '焯水后打泥，观察胀气。', 320),
  food('food_tomato_puree', '番茄泥', FoodCategory.VEGETABLE, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '去皮去籽打泥，酸性可能刺激，少量尝试。', 330),
  food('food_millet_porridge', '小米粥', FoodCategory.GRAIN, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮烂成细腻粥糊。', 340, { nutritionNote: '小米易煮烂，可作谷物补充。' }),
  food('food_corn_puree', '玉米泥', FoodCategory.GRAIN, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '取玉米粒打泥并过筛。', 350, { prepareMethod: '打泥后过筛去除皮渣。' }),
  food('food_cod_puree', '鳕鱼泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '蒸熟去刺打泥，富含优质蛋白。', 360),
  food('food_pork_puree', '猪肉泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '充分煮熟打泥。', 370),
  food('food_turkey_puree', '火鸡肉泥', FoodCategory.PROTEIN, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '煮烂打泥，首次少量。', 380),
  food('food_lamb_puree', '羊肉泥', FoodCategory.PROTEIN, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '充分煮熟打泥，气味较重可混合熟悉食物。', 390),
  food('food_mushroom_puree', '蘑菇泥', FoodCategory.VEGETABLE, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '充分煮熟打泥，首次少量。', 400),
  food('food_celery_puree', '芹菜泥', FoodCategory.VEGETABLE, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '焯水后打泥，纤维需过筛。', 410, { prepareMethod: '打泥后过筛更细腻。' }),
  food('food_asparagus_puree', '芦笋泥', FoodCategory.VEGETABLE, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '取嫩尖蒸熟打泥。', 420),
  food('food_eggplant_puree', '茄子泥', FoodCategory.VEGETABLE, 9, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟打泥，少量尝试。', 430),
  food('food_strawberry_puree', '草莓泥', FoodCategory.FRUIT, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '压泥或打泥，首次单独观察。', 440),
  food('food_mango_puree', '芒果泥', FoodCategory.FRUIT, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '熟芒果压泥，注意过敏。', 450),
  food('food_kiwi_puree', '猕猴桃泥', FoodCategory.FRUIT, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '压泥后少量尝试。', 460),
  food('food_watermelon_puree', '西瓜泥', FoodCategory.FRUIT, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '去籽打泥，夏季适量。', 470),
  food('food_papaya_puree', '木瓜泥', FoodCategory.FRUIT, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '熟木瓜压泥。', 480),
  food('food_plum_puree', '李子泥', FoodCategory.FRUIT, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸软去核打泥，观察便便。', 490),
  food('food_orange_puree', '橙子泥', FoodCategory.FRUIT, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '取汁或细泥，酸性，少量。', 500),
  food('food_black_rice_porridge', '黑米粥', FoodCategory.GRAIN, 7, 12, FoodStage.SOFT_LUMPY, AllergenLevel.LOW, '煮烂成粥，颗粒需足够软。', 510),
  food('food_buckwheat_porridge', '荞麦粥', FoodCategory.GRAIN, 8, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '煮软，首次单独观察。', 520),
  food('food_quinoa_porridge', '藜麦糊', FoodCategory.GRAIN, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮烂打糊，冲洗去皂苷。', 530),
  food('food_pasta_soft', '软意面碎', FoodCategory.GRAIN, 9, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '煮软剪碎，含小麦蛋白。', 540),
  food('food_rice_ball_soft', '软饭团', FoodCategory.GRAIN, 10, 12, FoodStage.FINGER_FOOD, AllergenLevel.LOW, '软饭捏小团，需全程看护。', 550),
  food('food_baby_biscuit', '婴儿磨牙饼干', FoodCategory.GRAIN, 9, 12, FoodStage.FINGER_FOOD, AllergenLevel.MEDIUM, '选择适龄饼干，坐着喂食。', 560, { safetyTips: [...COMMON_SAFETY, '避免躺着吃'] }),
  food('food_puff_snack', '婴儿泡芙', FoodCategory.GRAIN, 9, 12, FoodStage.FINGER_FOOD, AllergenLevel.MEDIUM, '入口即化型，每次少量。', 570),
  food('food_pork_liver_puree', '猪肝泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '充分煮熟打泥，每周不宜过多。', 580, { nutritionNote: '肝类含铁丰富，建议少量搭配。' }),
  food('food_chicken_liver_puree', '鸡肝泥', FoodCategory.PROTEIN, 8, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '煮熟打泥，首次少量。', 590),
  food('food_shrimp_puree', '虾泥', FoodCategory.PROTEIN, 9, 12, FoodStage.PUREE, AllergenLevel.HIGH, '蒸熟去壳打泥，高敏需单独观察。', 600, {
    avoidWhen: ['家族海鲜过敏史', '既往海鲜相关严重反应'],
    nutritionNote: '甲壳类过敏风险较高，建议在医生指导下添加。',
  }),
  food('food_scallop_puree', '扇贝泥', FoodCategory.PROTEIN, 10, 12, FoodStage.PUREE, AllergenLevel.HIGH, '蒸熟打泥，首次极少量。', 610, { avoidWhen: ['海鲜过敏史或未尝试过虾蟹类'] }),
  food('food_edamame_puree', '毛豆泥', FoodCategory.VEGETABLE, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '煮熟去皮打泥，大豆蛋白需观察。', 620),
  food('food_okra_puree', '秋葵泥', FoodCategory.VEGETABLE, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟打泥，质地偏黏。', 630),
  food('food_beet_puree', '甜菜泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟打泥，可能染色便便。', 640),
  food('food_radish_puree', '白萝卜泥', FoodCategory.VEGETABLE, 7, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮软打泥，辛辣需煮透。', 650),
  food('food_coconut_puree', '椰子泥', FoodCategory.FRUIT, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '少量椰肉打泥，观察消化。', 660),
  food('food_date_puree', '红枣泥', FoodCategory.FRUIT, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '去核蒸软打泥，天然甜味。', 670, { prepareMethod: '去核蒸熟，避免整颗。' }),
  food('food_sesame_paste_thin', '稀释芝麻酱', FoodCategory.GRAIN, 10, 12, FoodStage.PUREE, AllergenLevel.HIGH, '芝麻酱用温水调稀，花生芝麻过敏需谨慎。', 680, {
    avoidWhen: ['坚果或芝麻过敏史'],
    firstTryAmount: '半小勺',
  }),
  food('food_walnut_paste_thin', '核桃糊', FoodCategory.GRAIN, 10, 12, FoodStage.PUREE, AllergenLevel.HIGH, '核桃粉调糊，坚果高敏。', 690, { avoidWhen: ['坚果过敏史'] }),
  food('food_tofu_skin_soft', '软腐皮', FoodCategory.PROTEIN, 9, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '煮软剪碎。', 700),
  food('food_seaweed_soft', '软紫菜', FoodCategory.VEGETABLE, 10, 12, FoodStage.SOFT_LUMPY, AllergenLevel.LOW, '煮软剪碎，注意钠含量。', 710, { introTip: '选择低钠婴儿适用紫菜，少量。' }),
  food('food_yam_puree', '山药泥', FoodCategory.VEGETABLE, 6, 12, FoodStage.PUREE, AllergenLevel.LOW, '蒸熟打泥，黏液可能致痒，处理时戴手套。', 720),
  food('food_lotus_root_puree', '莲藕泥', FoodCategory.VEGETABLE, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮软打泥，纤维需过筛。', 730),
  food('food_green_bean_puree', '绿豆泥', FoodCategory.GRAIN, 8, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮烂打泥，适量。', 740),
  food('food_mixed_veggie_pot', '杂蔬锅泥', FoodCategory.VEGETABLE, 9, 12, FoodStage.PUREE, AllergenLevel.LOW, '多种已单独排敏的蔬菜混合打泥。', 750, { introTip: '仅混合宝宝已分别尝试过且耐受的蔬菜。' }),
  food('food_soft_tofu_cube', '软豆腐块', FoodCategory.PROTEIN, 9, 12, FoodStage.FINGER_FOOD, AllergenLevel.MEDIUM, '切小指节大小软块，坐着喂食。', 760),
  food('food_grape_mash', '葡萄泥', FoodCategory.FRUIT, 9, 12, FoodStage.PUREE, AllergenLevel.LOW, '去皮去籽打泥，禁止整颗。', 770, { safetyTips: [...COMMON_SAFETY, '禁止整颗葡萄，避免窒息'] }),
  food('food_cranberry_puree', '蔓越莓泥', FoodCategory.FRUIT, 9, 12, FoodStage.PUREE, AllergenLevel.LOW, '煮软打泥，酸味重，少量。', 780),
  food('food_chickpea_puree', '鹰嘴豆泥', FoodCategory.PROTEIN, 9, 12, FoodStage.PUREE, AllergenLevel.MEDIUM, '煮烂打泥，观察胀气。', 790),
  food('food_soft_boiled_egg', '软嫩蛋羹', FoodCategory.PROTEIN, 10, 12, FoodStage.SOFT_LUMPY, AllergenLevel.MEDIUM, '全蛋蒸嫩羹，确保熟透。', 800, {
    introTip: '若已耐受蛋黄，可在医生指导下尝试全蛋。',
    avoidWhen: ['蛋类严重过敏史'],
  }),
];

export const FOOD_PHASE2_NEW_PACK: FoodContentPackFile = {
  version: '2',
  contentVersion: VERSION,
  items: FOOD_PHASE2_NEW_ITEMS,
};
