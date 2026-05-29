#!/usr/bin/env ts-node
/**
 * 批量生成游戏独立封面 AI 插画。
 *
 * 默认使用 Pollinations（无需 API Key）；也可配置 DashScope / OpenAI。
 *
 * 用法：
 *   npm run media:games:generate
 *   npm run media:games:generate -- --force
 *   npm run media:games:generate -- --code gross_tummy_tracking_w004_w024 --limit 3
 *   npm run media:games:generate -- --offset 25 --limit 25
 */
import axios from 'axios';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

interface PromptItem {
  code: string;
  title: string;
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
  'server/content/games/ai-illustration-prompts.json',
);

type ImageProvider = 'pollinations' | 'dashscope' | 'openai';

function parseArgs(argv: string[]): {
  force: boolean;
  code?: string;
  offset: number;
  limit?: number;
  delayMs: number;
} {
  let force = false;
  let code: string | undefined;
  let offset = 0;
  let limit: number | undefined;
  let delayMs = 2500;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--force') {
      force = true;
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

  return { force, code, offset, limit, delayMs };
}

/** 稳定 seed；重生成时附加 salt，避免 --force 仍得到同一张畸变图 */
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
    if (items.length === 0) {
      throw new Error(`未找到 code=${args.code}`);
    }
  }
  if (args.offset > 0) {
    items = items.slice(args.offset);
  }
  if (args.limit && args.limit > 0) {
    items = items.slice(0, args.limit);
  }

  const seedSalt = args.force
    ? `:${process.env.IMAGE_GEN_SEED_SALT ?? 'retry1'}`
    : '';

  console.log(
    `开始生成 ${items.length} 张封面（provider=${provider}, offset=${args.offset}, force=${args.force}${seedSalt ? `, seedSalt=${seedSalt}` : ''}）`,
  );

  let success = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const targetPath = path.join(REPO_ROOT, item.outputFile);

    if (!args.force && fs.existsSync(targetPath)) {
      skipped += 1;
      console.log(`[${index + 1}/${items.length}] skip ${item.code}`);
      continue;
    }

    process.stdout.write(
      `[${index + 1}/${items.length}] ${item.code} (${item.title}) ... `,
    );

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
