/**
 * 将辅食内容包 imageUrl 同步为分类目录下的 JPG 公网路径。
 * 用法：node server/scripts/sync-food-image-urls.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

function foodImagePublicUrl(code, category) {
  return `/assets/content/foods/${category}/${code}.jpg`;
}

function patchFoodPack(filePath) {
  const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let updated = 0;
  for (const item of pack.items) {
    if (!item.code || !item.category) {
      continue;
    }
    const next = foodImagePublicUrl(item.code, item.category);
    if (item.imageUrl !== next) {
      item.imageUrl = next;
      updated += 1;
    }
  }
  fs.writeFileSync(filePath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
  return { total: pack.items.length, updated };
}

function patchIllustrationPrompts(filePath, codeToCategory) {
  if (!fs.existsSync(filePath)) {
    return { skipped: true };
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let updated = 0;
  for (const row of data.prompts ?? []) {
    const category = codeToCategory.get(row.code);
    if (!category) {
      continue;
    }
    const nextPublic = foodImagePublicUrl(row.code, category);
    const nextOutput = `client/src/assets/content/foods/${category}/${row.code}.jpg`;
    if (row.publicUrl !== nextPublic) {
      row.publicUrl = nextPublic;
      updated += 1;
    }
    if (row.outputFile !== nextOutput) {
      row.outputFile = nextOutput;
      updated += 1;
    }
  }
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  return { updated };
}

function buildCodeCategoryMap(filePath) {
  const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const map = new Map();
  for (const item of pack.items) {
    map.set(item.code, item.category);
  }
  return map;
}

function main() {
  const phase2Path = path.join(
    root,
    'server/content/foods/food-items.4-12m.phase2.json',
  );
  const phase1Path = path.join(
    root,
    'server/content/foods/food-items.4-12m.phase1.json',
  );

  const codeToCategory = buildCodeCategoryMap(phase2Path);
  const r1 = patchFoodPack(phase1Path);
  const r2 = patchFoodPack(phase2Path);
  const r3 = patchIllustrationPrompts(
    path.join(root, 'server/content/foods/ai-illustration-prompts.json'),
    codeToCategory,
  );
  const r4 = patchIllustrationPrompts(
    path.join(root, 'server/content/foods/ai-illustration-prompts.zh.json'),
    codeToCategory,
  );

  console.log('food-items phase1:', r1);
  console.log('food-items phase2:', r2);
  console.log('ai-illustration-prompts:', r3);
  console.log('ai-illustration-prompts.zh:', r4);
}

main();
