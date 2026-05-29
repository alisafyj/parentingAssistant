/**
 * 将游戏内容包 coverImage 同步为五类目录下的 JPG 公网路径。
 * 用法：node server/scripts/sync-game-cover-urls.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

const TAG_TO_FOLDER = {
  大运动: 'dayundong',
  精细运动: 'jingxiyundong',
  社交: 'shejiao',
  语言启蒙: 'yuyanqimeng',
  感官认知: 'ganguanrenzhi',
};

function coverPublicUrl(code, folderKey) {
  return `/assets/content/games/${folderKey}/${code}.jpg`;
}

function resolveFolder(item) {
  const tag = item.abilityTags?.[0];
  if (tag && TAG_TO_FOLDER[tag]) {
    return TAG_TO_FOLDER[tag];
  }
  throw new Error(`未知 abilityTag: ${tag} (${item.code})`);
}

function patchGamePack(filePath) {
  const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let updated = 0;
  for (const item of pack.items) {
    const folderKey = resolveFolder(item);
    const next = coverPublicUrl(item.code, folderKey);
    if (item.coverImage !== next) {
      item.coverImage = next;
      updated += 1;
    }
  }
  fs.writeFileSync(filePath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
  return { total: pack.items.length, updated };
}

function patchByAbilityTags(filePath) {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let updated = 0;
  for (const cat of data) {
    for (const game of cat.games) {
      const next = coverPublicUrl(game.key, cat.key);
      if (game.coverImage !== next) {
        game.coverImage = next;
        updated += 1;
      }
    }
  }
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  return { updated };
}

function patchIllustrationPrompts(filePath) {
  if (!fs.existsSync(filePath)) {
    return { skipped: true };
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const codeToFolder = new Map();
  const phase2 = JSON.parse(
    fs.readFileSync(
      path.join(root, 'server/content/games/games.0-12m.phase2.json'),
      'utf8',
    ),
  );
  for (const item of phase2.items) {
    codeToFolder.set(item.code, resolveFolder(item));
  }
  let updated = 0;
  for (const row of data.prompts ?? []) {
    const folderKey = codeToFolder.get(row.code);
    if (!folderKey) {
      continue;
    }
    const nextUrl = coverPublicUrl(row.code, folderKey);
    const nextFile = `client/src/assets/content/games/${folderKey}/${row.code}.jpg`;
    if (row.publicUrl !== nextUrl) {
      row.publicUrl = nextUrl;
      updated += 1;
    }
    if (row.outputFile !== nextFile) {
      row.outputFile = nextFile;
    }
  }
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  return { updated };
}

function main() {
  const gamesDir = path.join(root, 'server/content/games');
  const phase1 = patchGamePack(path.join(gamesDir, 'games.0-12m.phase1.json'));
  const phase2 = patchGamePack(path.join(gamesDir, 'games.0-12m.phase2.json'));
  const byTags = patchByAbilityTags(
    path.join(gamesDir, 'games-by-ability-tags.json'),
  );
  const prompts = patchIllustrationPrompts(
    path.join(gamesDir, 'ai-illustration-prompts.json'),
  );

  console.log('games.0-12m.phase1.json', phase1);
  console.log('games.0-12m.phase2.json', phase2);
  console.log('games-by-ability-tags.json', byTags);
  console.log('ai-illustration-prompts.json', prompts);
}

main();
