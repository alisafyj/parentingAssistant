/**
 * 胎教封面 CDN 同步：将内容包 coverImage 对齐 TOS 路径，并可删除本地 PNG。
 *
 * 说明：胎教活动元数据在 server/content/prenatal/prenatal-early-edu.by-week.json，
 * 非 games 表；接口返回时由 MediaService 将相对路径拼为 CDN 完整 URL。
 *
 * 用法：
 *   node server/scripts/sync-prenatal-edu-cdn.mjs
 *   node server/scripts/sync-prenatal-edu-cdn.mjs --delete-local
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coverImageForCode } from './prenatal-edu-cover-utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

const contentJsonPath = path.join(
  root,
  'server/content/prenatal/prenatal-early-edu.by-week.json',
);
const promptsJsonPath = path.join(
  root,
  'server/content/prenatal/prenatal-edu-cover-prompts.json',
);
const localEduDir = path.join(root, 'client/src/assets/content/prenatal/edu');

const LEGACY_PREFIX = '/assets/prenatal/edu/';

function patchContentPack() {
  const file = JSON.parse(fs.readFileSync(contentJsonPath, 'utf8'));
  let updated = 0;
  for (const week of file.items ?? []) {
    for (const activity of week.activities ?? []) {
      const next = coverImageForCode(activity.code);
      if (activity.coverImage !== next) {
        activity.coverImage = next;
        updated += 1;
      }
    }
  }
  fs.writeFileSync(contentJsonPath, `${JSON.stringify(file, null, 2)}\n`, 'utf8');
  return { weeks: file.items?.length ?? 0, updated };
}

function patchPrompts() {
  if (!fs.existsSync(promptsJsonPath)) {
    return { skipped: true };
  }
  const data = JSON.parse(fs.readFileSync(promptsJsonPath, 'utf8'));
  let updated = 0;
  for (const row of data.prompts ?? []) {
    if (!row.code) {
      continue;
    }
    const nextPublic = coverImageForCode(row.code);
    if (row.publicUrl !== nextPublic) {
      row.publicUrl = nextPublic;
      updated += 1;
    }
    const legacyOutput = `client/src/assets/content/prenatal/edu/${row.code}.png`;
    if (row.outputFile === legacyOutput) {
      row.outputFile = legacyOutput;
    }
  }
  fs.writeFileSync(promptsJsonPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  return { updated };
}

function deleteLocalCovers() {
  if (!fs.existsSync(localEduDir)) {
    return { deleted: 0 };
  }
  let deleted = 0;
  for (const name of fs.readdirSync(localEduDir)) {
    if (!name.endsWith('.png')) {
      continue;
    }
    fs.unlinkSync(path.join(localEduDir, name));
    deleted += 1;
  }
  return { deleted };
}

function main() {
  const deleteLocal = process.argv.includes('--delete-local');
  const content = patchContentPack();
  const prompts = patchPrompts();

  console.log('prenatal-early-edu.by-week.json:', content);
  console.log('prenatal-edu-cover-prompts.json:', prompts);
  console.log(`coverImage 规范：${LEGACY_PREFIX}{code}.png → /assets/content/prenatal/edu/{code}.png`);

  if (deleteLocal) {
    const { deleted } = deleteLocalCovers();
    console.log(`已删除本地封面 PNG：${deleted} 个（${localEduDir}）`);
  } else {
    console.log('保留本地文件；确认 CDN 可访问后执行：node server/scripts/sync-prenatal-edu-cdn.mjs --delete-local');
  }
}

main();
