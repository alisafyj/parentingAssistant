#!/usr/bin/env ts-node
/**
 * 批量生成胎教活动独立封面 AI 插画（风格与游戏/辅食一致）。
 *
 * 默认 Pollinations；跳过已存在的真实图（≥10KB），1×1 占位会被覆盖。
 *
 * 默认「单张模式」：只生成下一张尚未达标（<10KB）的封面，便于人工验收后再继续。
 *
 * 用法：
 *   npm run media:prenatal-edu:prompts
 *   npm run media:prenatal-edu:generate              # 下一张待生成
 *   npm run media:prenatal-edu:generate -- --code prenatal_edu_w01_rest --force
 *   npm run media:prenatal-edu:generate -- --batch --offset 0 --limit 12   # 批量（慎用）
 */
import axios from 'axios';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface PromptItem {
  code: string;
  title?: string;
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
  'server/content/prenatal/prenatal-edu-cover-prompts.json',
);

/** 小于此字节视为占位图，允许重新生成 */
const REAL_IMAGE_MIN_BYTES = 10_000;

/** 勿强制拉成正方形，避免人物拉伸；仅转 PNG */
const RESIZE_MAX = Number(process.env.IMAGE_GEN_MAX_EDGE ?? 0);

type ImageProvider = 'pollinations' | 'dashscope' | 'openai';

function parseArgs(argv: string[]): {
  force: boolean;
  batch: boolean;
  code?: string;
  offset: number;
  limit?: number;
  delayMs: number;
} {
  let force = false;
  let batch = false;
  let code: string | undefined;
  let offset = 0;
  let limit: number | undefined;
  let delayMs = 2500;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force') {
      force = true;
    } else if (arg === '--batch') {
      batch = true;
    } else if (arg === '--code') {
      code = argv[i + 1];
      i += 1;
    } else if (arg === '--offset') {
      offset = Number(argv[i + 1]);
      i += 1;
    } else if (arg === '--limit') {
      limit = Number(argv[i + 1]);
      i += 1;
    } else if (arg === '--delay') {
      delayMs = Number(argv[i + 1]);
      i += 1;
    }
  }

  return { force, batch, code, offset, limit, delayMs };
}

function seedFromCode(code: string, extraSalt = ''): number {
  const hash = crypto.createHash('md5').update(`${code}${extraSalt}`).digest('hex');
  return parseInt(hash.slice(0, 8), 16) % 1_000_000;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadPrompts(): PromptItem[] {
  const raw = JSON.parse(fs.readFileSync(PROMPTS_FILE, 'utf8')) as PromptFile;
  return raw.prompts;
}

function shouldSkipExisting(targetPath: string, force: boolean): boolean {
  if (force || !fs.existsSync(targetPath)) {
    return false;
  }
  const { size } = fs.statSync(targetPath);
  return size >= REAL_IMAGE_MIN_BYTES;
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
        width: 1536,
        height: 1024,
        nologo: true,
        model: process.env.IMAGE_GEN_MODEL ?? 'flux',
        seed,
        negative: negativePrompt,
      },
      responseType: 'arraybuffer',
      timeout: 180_000,
      headers: {
        Accept: 'image/*',
      },
    },
  );
  return Buffer.from(response.data);
}

async function generateDashscope(prompt: string): Promise<Buffer> {
  const apiKey = process.env.DASHSCOPE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('DASHSCOPE_API_KEY 未配置');
  }

  const createRes = await axios.post(
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
    {
      model: process.env.DASHSCOPE_IMAGE_MODEL ?? 'wanx-v1',
      input: { prompt },
      parameters: {
        size: '512*512',
        n: 1,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable',
      },
      timeout: 30_000,
    },
  );

  const taskId = createRes.data?.output?.task_id as string | undefined;
  if (!taskId) {
    throw new Error(`DashScope 创建任务失败: ${JSON.stringify(createRes.data)}`);
  }

  for (let attempt = 0; attempt < 40; attempt += 1) {
    await sleep(3000);
    const pollRes = await axios.get(
      `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`,
      {
        headers: { Authorization: `Bearer ${apiKey}` },
        timeout: 30_000,
      },
    );
    const status = pollRes.data?.output?.task_status as string | undefined;
    if (status === 'SUCCEEDED') {
      const url = pollRes.data?.output?.results?.[0]?.url as string | undefined;
      if (!url) {
        throw new Error(`DashScope 成功但无图片 URL: ${JSON.stringify(pollRes.data)}`);
      }
      const imageRes = await axios.get(url, { responseType: 'arraybuffer', timeout: 60_000 });
      return Buffer.from(imageRes.data);
    }
    if (status === 'FAILED') {
      throw new Error(`DashScope 生成失败: ${JSON.stringify(pollRes.data)}`);
    }
  }

  throw new Error(`DashScope 任务超时: ${taskId}`);
}

async function generateOpenAI(prompt: string): Promise<Buffer> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY 未配置');
  }

  const response = await axios.post(
    'https://api.openai.com/v1/images/generations',
    {
      model: process.env.OPENAI_IMAGE_MODEL ?? 'dall-e-3',
      prompt,
      size: '1024x1024',
      response_format: 'b64_json',
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 120_000,
    },
  );

  const b64 = response.data?.data?.[0]?.b64_json as string | undefined;
  if (!b64) {
    throw new Error(`OpenAI 返回异常: ${JSON.stringify(response.data)}`);
  }
  return Buffer.from(b64, 'base64');
}

async function generateImage(
  provider: ImageProvider,
  item: PromptItem,
  seedExtra = '',
): Promise<Buffer> {
  const seed = seedFromCode(item.code, seedExtra);
  if (provider === 'dashscope') {
    return generateDashscope(item.prompt);
  }
  if (provider === 'openai') {
    return generateOpenAI(item.prompt);
  }
  return generatePollinations(item.prompt, item.negativePrompt, seed);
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
    if (RESIZE_MAX > 0) {
      execSync(
        `sips -Z ${RESIZE_MAX} "${targetPath}"`,
        { stdio: 'pipe' },
      );
    }
  } catch {
    fs.renameSync(tempPath, targetPath);
  }
}

function filterPending(items: PromptItem[], force: boolean): PromptItem[] {
  return items.filter((item) => {
    const targetPath = path.join(REPO_ROOT, item.outputFile);
    return !shouldSkipExisting(targetPath, force);
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const provider = resolveProvider();
  let items = loadPrompts();

  if (args.code) {
    items = items.filter((item) => item.code === args.code);
    if (items.length === 0) {
      throw new Error(`未找到 code=${args.code}`);
    }
  } else if (!args.batch) {
    const pending = filterPending(items, args.force);
    if (pending.length === 0) {
      console.log('全部封面已存在（≥10KB），无需生成。指定 --code xxx --force 可重绘单张。');
      return;
    }
    const take = args.limit && args.limit > 0 ? args.limit : 1;
    items = pending.slice(args.offset, args.offset + take);
    console.log(
      `单张模式：待生成 ${pending.length} 张，本次处理 ${items.map((i) => i.code).join(', ')}`,
    );
  } else {
    if (args.offset > 0) {
      items = items.slice(args.offset);
    }
    if (args.limit && args.limit > 0) {
      items = items.slice(0, args.limit);
    }
  }

  const seedSalt = args.force
    ? `:${process.env.IMAGE_GEN_SEED_SALT ?? 'retry1'}`
    : '';

  console.log(
    `胎教封面：共 ${items.length} 条（provider=${provider}, offset=${args.offset}, force=${args.force}）`,
  );

  let success = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const targetPath = path.join(REPO_ROOT, item.outputFile);
    const label = item.title ? `${item.code} (${item.title})` : item.code;

    if (shouldSkipExisting(targetPath, args.force)) {
      skipped += 1;
      console.log(`[${index + 1}/${items.length}] skip ${label}`);
      continue;
    }

    process.stdout.write(`[${index + 1}/${items.length}] ${label} ... `);

    try {
      const buffer = await generateImage(provider, item, seedSalt);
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

  console.log(
    JSON.stringify(
      {
        provider,
        total: items.length,
        success,
        skipped,
        failed: failures.length,
        failures,
      },
      null,
      2,
    ),
  );

  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
