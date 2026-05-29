#!/usr/bin/env ts-node
/**
 * 内容包导入 CLI。
 *
 * 用法：
 *   npm run import:games -- --dry-run
 *   npm run import:games -- --file content/games/games.0-12m.phase1.json
 *   npm run import:foods -- --file content/foods/food-items.4-12m.phase1.json
 */
import * as fs from 'fs';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { importFoodContentPack, importGameContentPack, dryRunFoodContentPack, dryRunGameContentPack } from '../src/content/import-content.util';
import { FOOD_PHASE2_PACK } from '../src/content/packs/foods-phase2-full.pack';
import { GAME_PHASE2_PACK } from '../src/content/packs/games-phase2-full.pack';
import { Game } from '../src/modules/education/entities/game.entity';
import { FoodItem } from '../src/modules/nutrition/entities/food-item.entity';

function loadEnvFile(envPath: string, override = false): void {
  if (!fs.existsSync(envPath)) {
    return;
  }
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      return;
    }
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      return;
    }
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (override || !process.env[key]) {
      process.env[key] = value;
    }
  });
}

/** 与 NestJS ConfigModule 对齐：`.env` 本地配置优先于 `.env.development` */
function loadEnv(): void {
  const root = path.join(__dirname, '..');
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  loadEnvFile(path.join(root, '.env.development'));
  loadEnvFile(path.join(root, `.env.${nodeEnv}`));
  loadEnvFile(path.join(root, '.env'), true);
  loadEnvFile(path.join(root, '.env.local'), true);
  loadEnvFile(path.join(root, `.env.${nodeEnv}.local`), true);
}

function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? process.env.DATABASE_URI;
  if (!url?.trim()) {
    throw new Error(
      '未找到 DATABASE_URL。请在 server/.env.development 中配置，与 NestJS 启动使用同一连接串。',
    );
  }
  return url.trim();
}

function resolveDatabaseSsl(): boolean | { rejectUnauthorized: boolean } {
  const flag = process.env.DATABASE_SSL?.trim().toLowerCase();
  if (flag && ['true', '1', 'yes'].includes(flag)) {
    return { rejectUnauthorized: false };
  }
  return false;
}

function parseArgs(argv: string[]): {
  type: 'games' | 'foods';
  file?: string;
  dryRun: boolean;
  writeJson: boolean;
} {
  const typeArg = argv.find((arg) => arg === 'games' || arg === 'foods');
  const fileIndex = argv.indexOf('--file');
  const file = fileIndex >= 0 ? argv[fileIndex + 1] : undefined;
  return {
    type: typeArg === 'foods' ? 'foods' : 'games',
    file,
    dryRun: argv.includes('--dry-run'),
    writeJson: argv.includes('--write-json'),
  };
}

function resolvePack(type: 'games' | 'foods', file?: string): unknown {
  if (file) {
    const abs = path.isAbsolute(file) ? file : path.join(__dirname, '..', file);
    return JSON.parse(fs.readFileSync(abs, 'utf8'));
  }
  return type === 'games' ? GAME_PHASE2_PACK : FOOD_PHASE2_PACK;
}

function writeDefaultJson(type: 'games' | 'foods'): void {
  const pack = type === 'games' ? GAME_PHASE2_PACK : FOOD_PHASE2_PACK;
  const dir =
    type === 'games'
      ? path.join(__dirname, '../content/games')
      : path.join(__dirname, '../content/foods');
  fs.mkdirSync(dir, { recursive: true });
  const filename =
    type === 'games'
      ? 'games.0-12m.phase2.json'
      : 'food-items.4-12m.phase2.json';
  fs.writeFileSync(path.join(dir, filename), `${JSON.stringify(pack, null, 2)}\n`);
  console.log(`已写入 ${path.join(dir, filename)}`);
}

async function main(): Promise<void> {
  loadEnv();
  const args = parseArgs(process.argv.slice(2));

  if (args.writeJson) {
    writeDefaultJson(args.type);
    return;
  }

  const pack = resolvePack(args.type, args.file);

  if (args.dryRun) {
    const report =
      args.type === 'games'
        ? dryRunGameContentPack(pack)
        : dryRunFoodContentPack(pack);
    console.log(
      JSON.stringify(
        {
          type: args.type,
          dryRun: true,
          mode: 'validate-only',
          note: 'created 表示校验通过且 reviewStatus=approved 的条数；正式导入需连接数据库',
          ...report,
        },
        null,
        2,
      ),
    );
    return;
  }

  const dataSource = new DataSource({
    type: 'postgres',
    url: resolveDatabaseUrl(),
    ssl: resolveDatabaseSsl(),
    entities: [path.join(__dirname, '../src/**/*.entity.ts')],
    synchronize: false,
    connectTimeoutMS: 5000,
  });

  await dataSource.initialize();
  const report =
    args.type === 'games'
      ? await importGameContentPack(dataSource.getRepository(Game), pack, {
          dryRun: args.dryRun,
        })
      : await importFoodContentPack(dataSource.getRepository(FoodItem), pack, {
          dryRun: args.dryRun,
        });

  console.log(
    JSON.stringify(
      {
        type: args.type,
        dryRun: args.dryRun,
        ...report,
      },
      null,
      2,
    ),
  );

  await dataSource.destroy();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
