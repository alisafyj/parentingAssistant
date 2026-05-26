#!/usr/bin/env ts-node
/**
 * 下架无 code 的早期种子游戏，避免与 Phase 1 内容包重复并占列表前排。
 */
import * as fs from 'fs';
import { DataSource } from 'typeorm';
import { GameStatus } from '../src/modules/education/enums/game-status.enum';

function loadEnvFile(envPath: string): void {
  if (!fs.existsSync(envPath)) {
    return;
  }
  fs.readFileSync(envPath, 'utf8')
    .split('\n')
    .forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        return;
      }
      const eq = trimmed.indexOf('=');
      if (eq <= 0) {
        return;
      }
      process.env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
    });
}

async function main(): Promise<void> {
  loadEnvFile('.env');
  const ds = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL,
  });
  await ds.initialize();

  const result = await ds.query(
    `UPDATE games SET status = $1 WHERE code IS NULL AND status = $2 RETURNING id, title`,
    [GameStatus.ARCHIVED, GameStatus.PUBLISHED],
  );

  console.log(
    JSON.stringify(
      {
        archived: result.length,
        titles: result.map((row: { title: string }) => row.title),
      },
      null,
      2,
    ),
  );

  await ds.destroy();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
