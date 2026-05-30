/**
 * 胎教活动封面：在仓库内生成占位 PNG，便于本地预览；正式环境请上传 CDN。
 *
 * JSON 中路径：/assets/content/prenatal/edu/{code}.png
 * 与早教游戏相同：小程序通过 TARO_APP_MEDIA_CDN 拼成
 *   https://<cdn>/assets/content/prenatal/edu/{code}.png
 *
 * 勿从早教游戏 CDN/本地 games 目录复制——胎教与出生后游戏是两套素材。
 *
 * 用法：
 *   node server/scripts/generate-prenatal-early-edu.mjs
 *   node server/scripts/copy-prenatal-edu-covers.mjs   # 可选，仅本地占位
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const outDir = join(root, 'client/src/assets/content/prenatal/edu');
const jsonPath = join(root, 'server/content/prenatal/prenatal-early-edu.by-week.json');

/** 1×1 占位 PNG（浅粉），上传 CDN 前本地开发用 */
const PLACEHOLDER_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const LEGACY_TYPE_COVER_PREFIX = 'cover-';

function loadActivityCodes() {
  const file = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const codes = [];
  for (const week of file.items ?? []) {
    for (const activity of week.activities ?? []) {
      if (!activity.code) {
        throw new Error(`孕 ${week.pregnancyWeek} 周存在缺少 code 的活动`);
      }
      codes.push(activity.code);
    }
  }
  return codes;
}

function removeLegacyTypeCovers() {
  if (!existsSync(outDir)) {
    return;
  }
  for (const name of readdirSync(outDir)) {
    if (name.startsWith(LEGACY_TYPE_COVER_PREFIX) && name.endsWith('.png')) {
      unlinkSync(join(outDir, name));
      console.log(`removed legacy ${name}`);
    }
  }
}

mkdirSync(outDir, { recursive: true });
removeLegacyTypeCovers();

const codes = loadActivityCodes();
const expectedCodes = new Set(codes);

for (const code of codes) {
  const dest = join(outDir, `${code}.png`);
  if (!existsSync(dest)) {
    writeFileSync(dest, PLACEHOLDER_PNG);
    console.log(`${code}.png ← placeholder (upload real art to CDN)`);
  }
}

for (const name of readdirSync(outDir)) {
  if (!name.endsWith('.png') || name.startsWith(LEGACY_TYPE_COVER_PREFIX)) {
    continue;
  }
  const code = name.replace(/\.png$/, '');
  if (!expectedCodes.has(code)) {
    unlinkSync(join(outDir, name));
    console.log(`removed orphan ${name}`);
  }
}

console.log(
  `Done. ${codes.length} codes; CDN object key = /assets/content/prenatal/edu/{code}.png`,
);
