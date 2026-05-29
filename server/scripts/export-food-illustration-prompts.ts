#!/usr/bin/env ts-node
/**
 * 导出 Phase 2 辅食插画 AI 提示词。
 */
import * as fs from 'fs';
import * as path from 'path';
import {
  buildFoodIllustrationPrompt,
  FOOD_MEDIA_WORKSPACE_ROOT,
} from '../src/content/food-media.util';
import { FOOD_PHASE2_ITEMS } from '../src/content/packs/foods-phase2-full.pack';

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function main(): void {
  const prompts = FOOD_PHASE2_ITEMS.map(buildFoodIllustrationPrompt);
  const outputDir = path.join(__dirname, '../content/foods');
  const assetRoot = path.join(__dirname, '../..', FOOD_MEDIA_WORKSPACE_ROOT);

  fs.mkdirSync(outputDir, { recursive: true });
  fs.mkdirSync(assetRoot, { recursive: true });

  const headers = ['code', 'name', 'outputFile', 'publicUrl', 'prompt', 'negativePrompt'];
  const rows = prompts.map((item) =>
    [item.code, item.name, item.outputFile, item.publicUrl, item.prompt, item.negativePrompt]
      .map(csvEscape)
      .join(','),
  );

  fs.writeFileSync(
    path.join(outputDir, 'ai-illustration-prompts.json'),
    `${JSON.stringify({ version: 'food-phase2', total: prompts.length, prompts }, null, 2)}\n`,
  );
  fs.writeFileSync(
    path.join(outputDir, 'ai-illustration-prompts.csv'),
    `${headers.join(',')}\n${rows.join('\n')}\n`,
  );

  fs.writeFileSync(
    path.join(assetRoot, 'README.md'),
    [
      '# 辅食食材插画',
      '',
      '```text',
      'client/src/assets/content/foods/{foodCode}.png',
      '```',
      '',
      '提示词：`server/content/foods/ai-illustration-prompts.json`',
      '',
    ].join('\n'),
  );

  console.log(JSON.stringify({ total: prompts.length }, null, 2));
}

main();
