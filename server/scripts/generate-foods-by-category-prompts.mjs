/**
 * 从辅食内容包按 category 归类，生成全中文 AI 插画 prompt JSON / CSV。
 * 用法：node server/scripts/generate-foods-by-category-prompts.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

const CATEGORY_ORDER = [
  { label: '谷物主食', key: 'grain' },
  { label: '蔬菜', key: 'vegetable' },
  { label: '水果', key: 'fruit' },
  { label: '蛋白质', key: 'protein' },
  { label: '乳制品', key: 'dairy' },
];

const STAGE_LABEL = {
  puree: '细腻泥糊',
  soft_lumpy: '软烂小颗粒',
  finger_food: '手指食物',
};

const ALLERGEN_LABEL = {
  low: '低敏',
  medium: '需观察',
  high: '高风险',
};

const NEGATIVE_PROMPT_ZH =
  '不要写实摄影、整颗坚果、易呛食大块、婴儿蜂蜜、生肉、水印、任何文字、Logo、医院或诊断场景、封面类大字标题';

function loadFoodItems() {
  const phase1Path = path.join(
    root,
    'server/content/foods/food-items.4-12m.phase1.json',
  );
  const phase2Path = path.join(
    root,
    'server/content/foods/food-items.4-12m.phase2.json',
  );
  const byCode = new Map();
  for (const file of [phase1Path, phase2Path]) {
    if (!fs.existsSync(file)) {
      continue;
    }
    const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const item of pack.items) {
      byCode.set(item.code, item);
    }
  }
  return [...byCode.values()].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function buildChinesePrompt(item) {
  const categoryLabel =
    CATEGORY_ORDER.find((c) => c.key === item.category)?.label ?? item.category;
  const stageLabel = STAGE_LABEL[item.stage] ?? item.stage;
  const allergenLabel = ALLERGEN_LABEL[item.allergenLevel] ?? item.allergenLevel;

  const chunks = [
    '温暖柔和的马卡龙色系扁平矢量插画，圆润造型，中式育儿 App 温馨风格',
    '单一种婴儿友好食材，盛放在小号碗中，呈泥状或软烂小块，干净浅色背景，非写实',
    `4–12 月龄辅食列表缩略图，分类「${categoryLabel}」`,
    `食材「${item.name}」，质地「${stageLabel}」，过敏风险「${allergenLabel}」`,
  ];

  if (item.nutritionNote?.trim()) {
    chunks.push(`营养说明：${item.nutritionNote.trim()}`);
  }
  if (item.prepareMethod?.trim()) {
    chunks.push(`制作要点：${item.prepareMethod.trim()}`);
  }
  if (item.introTip?.trim()) {
    chunks.push(`添加提示：${item.introTip.trim()}`);
  }
  if (item.firstTryAmount?.trim()) {
    chunks.push(`首次尝试量：${item.firstTryAmount.trim()}`);
  }
  if (item.minAgeMonth != null) {
    const maxPart =
      item.maxAgeMonth != null ? `至 ${item.maxAgeMonth} 月龄` : '';
    chunks.push(`适用月龄约 ${item.minAgeMonth} 月龄起${maxPart}`);
  }
  if (item.safetyTips?.length) {
    chunks.push(`安全原则：${item.safetyTips.join('、')}`);
  }

  chunks.push(
    '构图：碗中食物为主体居中，1:1 方图，柔和配色，无人物',
  );
  chunks.push(
    '画面中不要出现任何文字、Logo、水印，尤其不要出现封面类的大字标题或食材名称大字',
  );

  const normalized = chunks
    .map((c) => c.replace(/[。.]+$/u, '').trim())
    .filter(Boolean);
  return `${normalized.join('。')}。`;
}

function escapeCsv(value) {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function main() {
  const items = loadFoodItems();
  const grouped = new Map(CATEGORY_ORDER.map((c) => [c.key, []]));

  const flatPrompts = [];

  for (const item of items) {
    if (!grouped.has(item.category)) {
      console.warn('跳过未知 category:', item.code, item.category);
      continue;
    }
    const prompt = buildChinesePrompt(item);
    const negativePrompt = NEGATIVE_PROMPT_ZH;
    const imageUrl = item.imageUrl ?? `/assets/content/foods/${item.code}.png`;

    const foodEntry = {
      label: item.name,
      key: item.code,
      prompt,
      negativePrompt,
      imageUrl,
    };

    grouped.get(item.category).push(foodEntry);
    flatPrompts.push({
      code: item.code,
      name: item.name,
      category: item.category,
      categoryLabel:
        CATEGORY_ORDER.find((c) => c.key === item.category)?.label ?? '',
      outputFile: `client/src/assets/content/foods/${item.code}.png`,
      publicUrl: imageUrl,
      prompt,
      negativePrompt,
    });
  }

  const byCategory = CATEGORY_ORDER.map(({ label, key }) => ({
    label,
    key,
    foods: grouped.get(key) ?? [],
  }));

  const foodsDir = path.join(root, 'server/content/foods');
  const jsonPath = path.join(foodsDir, 'foods-by-category-prompts.json');
  const flatJsonPath = path.join(foodsDir, 'ai-illustration-prompts.zh.json');
  const csvPath = path.join(foodsDir, 'ai-illustration-prompts.zh.csv');

  fs.writeFileSync(jsonPath, `${JSON.stringify(byCategory, null, 2)}\n`, 'utf8');

  fs.writeFileSync(
    flatJsonPath,
    `${JSON.stringify(
      {
        version: 'food-phase2-zh',
        total: flatPrompts.length,
        prompts: flatPrompts,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  const csvHeader =
    'code,name,category,categoryLabel,outputFile,publicUrl,prompt,negativePrompt';
  const csvBody = flatPrompts
    .map((row) =>
      [
        row.code,
        row.name,
        row.category,
        row.categoryLabel,
        row.outputFile,
        row.publicUrl,
        row.prompt,
        row.negativePrompt,
      ]
        .map(escapeCsv)
        .join(','),
    )
    .join('\n');
  fs.writeFileSync(csvPath, `${csvHeader}\n${csvBody}\n`, 'utf8');

  console.log('written:', jsonPath);
  console.log('written:', flatJsonPath);
  console.log('written:', csvPath);
  for (const cat of byCategory) {
    console.log(`  ${cat.label}: ${cat.foods.length} foods`);
  }
}

main();
