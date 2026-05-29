#!/usr/bin/env ts-node
/**
 * 批量生成辅食食材 AI 插画（风格与游戏封面一致）。
 */
import axios from 'axios';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface PromptItem {
  code: string;
  name: string;
  outputFile: string;
  prompt: string;
  negativePrompt: string;
}

interface PromptFile {
  prompts: PromptItem[];
}

const REPO_ROOT = path.join(__dirname, '../..');
const PROMPTS_FILE = path.join(
  REPO_ROOT,
  'server/content/foods/ai-illustration-prompts.json',
);

type ImageProvider = 'pollinations' | 'dashscope' | 'openai';

function parseArgs(argv: string[]): {
  force: boolean;
  code?: string;
  limit?: number;
  delayMs: number;
} {
  let force = false;
  let code: string | undefined;
  let limit: number | undefined;
  let delayMs = 2500;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force') {
      force = true;
    } else if (arg === '--code') {
      code = argv[i + 1];
      i += 1;
    } else if (arg === '--limit') {
      limit = Number(argv[i + 1]);
      i += 1;
    } else if (arg === '--delay') {
      delayMs = Number(argv[i + 1]);
      i += 1;
    }
  }

  return { force, code, limit, delayMs };
}

function seedFromCode(code: string): number {
  const hash = crypto.createHash('md5').update(code).digest('hex');
  return parseInt(hash.slice(0, 8), 16) % 1_000_000;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadPrompts(): PromptItem[] {
  const raw = JSON.parse(fs.readFileSync(PROMPTS_FILE, 'utf8')) as PromptFile;
  return raw.prompts;
}

function resolveProvider(): ImageProvider {
  const provider = (process.env.IMAGE_GEN_PROVIDER ?? 'pollinations').toLowerCase();
  if (provider === 'dashscope' || provider === 'openai' || provider === 'pollinations') {
    return provider;
  }
  return 'pollinations';
}

async function generatePollinations(
  prompt: string,
  negativePrompt: string,
  seed: number,
): Promise<Buffer> {
  const response = await axios.get(
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`,
    {
      params: {
        width: 512,
        height: 512,
        nologo: true,
        model: process.env.IMAGE_GEN_MODEL ?? 'flux',
        seed,
        negative: negativePrompt,
      },
      responseType: 'arraybuffer',
      timeout: 180_000,
      headers: { Accept: 'image/*' },
    },
  );
  return Buffer.from(response.data);
}

async function generateImage(
  provider: ImageProvider,
  item: PromptItem,
): Promise<Buffer> {
  const seed = seedFromCode(item.code);
  if (provider === 'pollinations') {
    return generatePollinations(item.prompt, item.negativePrompt, seed);
  }
  throw new Error(`辅食批量生成当前仅内置 pollinations，收到 provider=${provider}`);
}

function writeAsPng(buffer: Buffer, targetPath: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const tempPath = `${targetPath}.tmp`;
  fs.writeFileSync(tempPath, buffer);

  try {
    execSync(`sips -s format png "${tempPath}" --out "${targetPath}"`, {
      stdio: 'pipe',
    });
    fs.unlinkSync(tempPath);
  } catch {
    fs.renameSync(tempPath, targetPath);
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const provider = resolveProvider();
  let items = loadPrompts();

  if (args.code) {
    items = items.filter((item) => item.code === args.code);
  }
  if (args.limit && args.limit > 0) {
    items = items.slice(0, args.limit);
  }

  console.log(`辅食插画：${items.length} 张（provider=${provider}）`);

  let success = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const targetPath = path.join(REPO_ROOT, item.outputFile);

    if (!args.force && fs.existsSync(targetPath)) {
      skipped += 1;
      continue;
    }

    process.stdout.write(`[${index + 1}/${items.length}] ${item.code} ... `);

    try {
      const buffer = await generateImage(provider, item);
      writeAsPng(buffer, targetPath);
      success += 1;
      console.log('ok');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${item.code}: ${message}`);
      console.log(`fail (${message})`);
    }

    if (index < items.length - 1) {
      await sleep(args.delayMs);
    }
  }

  console.log(JSON.stringify({ success, skipped, failed: failures.length, failures }, null, 2));
  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
