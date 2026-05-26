#!/usr/bin/env ts-node
/**
 * 为 Phase 1 游戏批量生成封面占位图。
 *
 * 从现有模块插画复制到 client/src/assets/content/games/{code}/cover.png，
 * 后续可用 AI 生成图覆盖同路径，再执行 npm run import:games 同步数据库 URL。
 */
import * as fs from 'fs';
import * as path from 'path';
import {
  GAME_MODULE_PLACEHOLDER_FILE,
  gameCoverWorkspacePath,
} from '../src/content/game-media.util';
import { GAME_PHASE1_ITEMS } from '../src/content/packs/games-phase1.pack';

const REPO_ROOT = path.join(__dirname, '../..');

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function main(): void {
  let created = 0;
  let skipped = 0;

  for (const item of GAME_PHASE1_ITEMS) {
    const sourceRelative = GAME_MODULE_PLACEHOLDER_FILE[item.module];
    const sourcePath = path.join(REPO_ROOT, sourceRelative);
    const targetRelative = gameCoverWorkspacePath(item.code);
    const targetPath = path.join(REPO_ROOT, targetRelative);

    if (!fs.existsSync(sourcePath)) {
      console.error(`[skip] 模块占位图不存在: ${sourceRelative} (${item.code})`);
      skipped += 1;
      continue;
    }

    ensureDir(path.dirname(targetPath));

    if (fs.existsSync(targetPath)) {
      skipped += 1;
      continue;
    }

    fs.copyFileSync(sourcePath, targetPath);
    created += 1;
  }

  console.log(
    `游戏封面占位图完成：新建 ${created}，跳过 ${skipped}，共 ${GAME_PHASE1_ITEMS.length} 条`,
  );
}

main();
