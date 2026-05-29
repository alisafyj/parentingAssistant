/**
 * 从 games.0-12m.phase1/phase2.json 按 abilityTags 归类，生成插画 prompt 分组 JSON。
 * 用法：node server/scripts/generate-games-by-ability-tags.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

const CATEGORY_ORDER = [
  { label: '大运动', key: 'dayundong' },
  { label: '精细运动', key: 'jingxiyundong' },
  { label: '社交', key: 'shejiao' },
  { label: '语言启蒙', key: 'yuyanqimeng' },
  { label: '感官认知', key: 'ganguanrenzhi' },
];

/** @param {import('../content/games/games.0-12m.phase2.json').items[0]} item */
function buildChinesePrompt(item) {
  const tag = item.abilityTags?.[0] ?? '';
  const interactStep = item.steps?.find((s) => s.title === '互动');
  const interactDesc = interactStep?.desc?.trim() ?? '';
  const chunks = [
    '温暖柔和的马卡龙色系扁平矢量插画，圆润造型，中式育儿 App 温馨卡通风格，非写实、简约五官',
    `0–12 月龄亲子早教封面插画，能力标签「${tag}」`,
    `活动「${item.title}」：${item.description}`,
  ];
  if (item.purpose) {
    chunks.push(`训练目的：${item.purpose}`);
  }
  if (interactDesc && interactDesc !== item.description) {
    chunks.push(`互动要点：${interactDesc}`);
  }
  if (item.materials?.trim()) {
    chunks.push(`所需道具：${item.materials.trim()}`);
  }
  if (item.minAgeWeek != null && item.maxAgeWeek != null) {
    const monthPart =
      item.minAgeMonth != null && item.maxAgeMonth != null
        ? `，约 ${item.minAgeMonth}–${item.maxAgeMonth} 月龄`
        : '';
    const durationPart = item.durationMin ? `，建议时长约 ${item.durationMin} 分钟` : '';
    chunks.push(
      `适用周龄约第 ${item.minAgeWeek}–${item.maxAgeWeek} 周${monthPart}${durationPart}`,
    );
  }
  if (item.safetyTips?.length) {
    chunks.push(`安全原则：${item.safetyTips.join('、')}`);
  }
  chunks.push(
    '构图：宝宝与看护人同框，看护人手在旁，中景侧身或四分之三视角，避免正面大头特写；干净室内背景，主体居中，1:1 方图',
  );
  chunks.push(
    '画面中不要出现任何文字、Logo、水印，尤其不要出现封面类的大字标题或标语',
  );
  const normalized = chunks.map((c) => c.replace(/[。.]+$/u, '').trim()).filter(Boolean);
  return `${normalized.join('。')}。`;
}

function loadItems() {
  const phase1Path = path.join(root, 'server/content/games/games.0-12m.phase1.json');
  const phase2Path = path.join(root, 'server/content/games/games.0-12m.phase2.json');
  const phase1 = JSON.parse(fs.readFileSync(phase1Path, 'utf8'));
  const phase2 = JSON.parse(fs.readFileSync(phase2Path, 'utf8'));
  const byCode = new Map();
  for (const item of [...phase1.items, ...phase2.items]) {
    byCode.set(item.code, item);
  }
  return [...byCode.values()].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function main() {
  const items = loadItems();
  const grouped = new Map(CATEGORY_ORDER.map((c) => [c.label, []]));

  const labelToFolderKey = Object.fromEntries(
    CATEGORY_ORDER.map((c) => [c.label, c.key]),
  );

  for (const item of items) {
    const tag = item.abilityTags?.[0];
    if (!tag || !grouped.has(tag)) {
      console.warn('跳过未知 abilityTag:', item.code, tag);
      continue;
    }
    const folderKey = labelToFolderKey[tag];
    grouped.get(tag).push({
      label: item.title,
      key: item.code,
      coverImage: `/assets/content/games/${folderKey}/${item.code}.jpg`,
      prompt: buildChinesePrompt(item),
    });
  }

  const output = CATEGORY_ORDER.map(({ label, key }) => ({
    label,
    key,
    games: grouped.get(label) ?? [],
  }));

  const outPath = path.join(root, 'server/content/games/games-by-ability-tags.json');
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log('written:', outPath);
  for (const cat of output) {
    console.log(`  ${cat.label}: ${cat.games.length} games`);
  }
}

main();
