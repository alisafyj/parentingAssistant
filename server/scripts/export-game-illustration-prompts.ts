#!/usr/bin/env ts-node
/**
 * 导出 Phase 1 游戏独立封面图 AI 提示词。
 *
 * 输出：
 * - server/content/games/ai-illustration-prompts.json
 * - server/content/games/ai-illustration-prompts.csv
 *
 * AI 生成图片后，按 outputFile 放入 client/src/assets/content/games/{code}/cover.png，
 * 再执行 npm run import:games 即可把同名 URL 批量写入数据库。
 */
import * as fs from 'fs';
import * as path from 'path';
import {
  buildGameIllustrationPrompt,
  GAME_MEDIA_WORKSPACE_ROOT,
} from '../src/content/game-media.util';
import { GAME_PHASE2_ITEMS } from '../src/content/packs/games-phase2-full.pack';

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function writeCsv(
  filePath: string,
  prompts: ReturnType<typeof buildGameIllustrationPrompt>[],
): void {
  const headers = [
    'code',
    'title',
    'module',
    'outputFile',
    'publicUrl',
    'prompt',
    'negativePrompt',
  ];
  const rows = prompts.map((item) =>
    [
      item.code,
      item.title,
      item.module,
      item.outputFile,
      item.publicUrl,
      item.prompt,
      item.negativePrompt,
    ]
      .map(csvEscape)
      .join(','),
  );
  fs.writeFileSync(filePath, `${headers.join(',')}\n${rows.join('\n')}\n`);
}

function main(): void {
  const prompts = GAME_PHASE2_ITEMS.map(buildGameIllustrationPrompt);
  const outputDir = path.join(__dirname, '../content/games');
  const assetRoot = path.join(__dirname, '../..', GAME_MEDIA_WORKSPACE_ROOT);

  ensureDir(outputDir);
  ensureDir(assetRoot);
  prompts.forEach((item) => {
    ensureDir(path.dirname(path.join(__dirname, '../..', item.outputFile)));
  });

  fs.writeFileSync(
    path.join(outputDir, 'ai-illustration-prompts.json'),
    `${JSON.stringify({ version: 'game-phase2', total: prompts.length, prompts }, null, 2)}\n`,
  );
  writeCsv(path.join(outputDir, 'ai-illustration-prompts.csv'), prompts);

  fs.writeFileSync(
    path.join(assetRoot, 'README.md'),
    [
      '# 游戏独立封面图',
      '',
      'AI 生成图片后按以下规则放置：',
      '',
      '```text',
      'client/src/assets/content/games/{gameCode}/cover.png',
      '```',
      '',
      '对应数据库 URL：',
      '',
      '```text',
      '/assets/content/games/{gameCode}/cover.png',
      '```',
      '',
      '生成提示词见 `server/content/games/ai-illustration-prompts.json` 或 CSV。',
      '',
    ].join('\n'),
  );

  console.log(
    JSON.stringify(
      {
        total: prompts.length,
        json: path.join(outputDir, 'ai-illustration-prompts.json'),
        csv: path.join(outputDir, 'ai-illustration-prompts.csv'),
        assetRoot: GAME_MEDIA_WORKSPACE_ROOT,
      },
      null,
      2,
    ),
  );
}

main();
