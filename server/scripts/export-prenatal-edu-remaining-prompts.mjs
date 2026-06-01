/**
 * 导出 w11 起剩余胎教封面提示词包（前 10 张 w01–w10 已保留成品图）。
 * 用法：node server/scripts/export-prenatal-edu-remaining-prompts.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const srcPath = join(root, 'server/content/prenatal/prenatal-edu-cover-prompts.json');
const jsonOut = join(root, 'server/content/prenatal/prenatal-edu-cover-prompts.remaining.json');
const mdOut = join(root, 'server/content/prenatal/prenatal-edu-cover-prompts.remaining.md');

const KEPT_CODES = new Set([
  'prenatal_edu_w01_rest',
  'prenatal_edu_w02_rhythm',
  'prenatal_edu_w03_partner',
  'prenatal_edu_w04_journal',
  'prenatal_edu_w05_affirm',
  'prenatal_edu_w06_nap',
  'prenatal_edu_w07_music',
  'prenatal_edu_w08_slow',
  'prenatal_edu_w09_midday',
  'prenatal_edu_w10_read',
]);

const STYLE_BASE =
  '温暖柔和的马卡龙色系扁平矢量插画，圆润造型，中式育儿 App 温馨风格，非写实。孕期胎教活动封面，3:2 横构图（建议 1536×1024），干净浅色背景，无文字、无 Logo、无水印。';

const NEGATIVE_PROMPT =
  '不要写实摄影、裸露腹部特写、医疗仪器、医院场景、刺眼强光、大声喇叭、水印、任何文字、Logo、畸形五官、五官错位、变形脸、多余手指、肢体扭曲、比例失调、断肢、漂浮的手、手臂与身体断开、恐怖或惊悚元素';

function buildImageGenPromptEn(item) {
  const base =
    '3:2 landscape flat vector illustration, warm macaron colors, Chinese parenting app, non-photorealistic, cute simplified symmetric face, normal body proportions, pink beige palette, no text no logo.';
  const limb =
    'Arms fully connected from shoulder to wrist, simple hands with five fingers, no floating or disconnected limbs.';
  const isMulti =
    item.type === 'partner' || /伴侣|家人|家庭/.test(item.title);
  const multi = isMulti
    ? ' Two people on sofa, each holds warm mug or hands on own lap only, no hand on belly, no reaching across.'
    : '';
  return `${base} ${limb}${multi} ${item.prompt}`;
}

function buildMarkdown(payload) {
  const lines = [
    '# 胎教封面提示词包（剩余待生成）',
    '',
    `**已保留成品**：w01–w10（${payload.keptCount} 张）`,
    '',
    `**本包待生成**：${payload.remainingCount} 张（自 w11 起，含 w28_music 等未保留项）`,
    '',
    '## 通用规范',
    '',
    '| 项 | 说明 |',
    '| --- | --- |',
    '| 比例 | 3:2 横图，建议 1536×1024；**勿** `sips -z 1024 1024` 拉方 |',
    '| 输出 | `client/src/assets/content/prenatal/edu/{code}.png` |',
    '| 生图 | Cursor 单张高质量；双人场景手放膝或捧杯，避免断肢 |',
    '',
    '### 统一负向',
    '',
    '```text',
    payload.negativePrompt,
    '```',
    '',
    '### 统一风格前缀（可选拼在正向前）',
    '',
    '```text',
    payload.styleBase,
    '```',
    '',
    '## 索引',
    '',
    '| 序号 | code | 孕周 | 标题 | 类型 |',
    '| ---: | --- | ---: | --- | --- |',
  ];

  payload.prompts.forEach((item, index) => {
    lines.push(
      `| ${index + 1} | \`${item.code}\` | ${item.pregnancyWeek} | ${item.title} | ${item.type} |`,
    );
  });

  lines.push('', '---', '');

  for (const item of payload.prompts) {
    lines.push(`## ${item.code} · ${item.title}`, '');
    lines.push(`- **孕周**：${item.pregnancyWeek}`);
    lines.push(`- **类型**：${item.type}`);
    lines.push(`- **文件**：\`${item.code}.png\``, '');
    lines.push('**正向（中文）**', '', '```text', item.prompt, '```', '');
    lines.push('**正向（英文 · Cursor 生图）**', '', '```text', item.imageGenPromptEn, '```', '');
    lines.push('---', '');
  }

  return `${lines.join('\n')}\n`;
}

const data = JSON.parse(readFileSync(srcPath, 'utf8'));
const remaining = data.prompts.filter((p) => !KEPT_CODES.has(p.code));

const payload = {
  version: 'prenatal-edu-cover-remaining-v1',
  keptCodes: [...KEPT_CODES],
  keptCount: KEPT_CODES.size,
  remainingCount: remaining.length,
  styleBase: STYLE_BASE,
  negativePrompt: NEGATIVE_PROMPT,
  outputDir: 'client/src/assets/content/prenatal/edu/',
  prompts: remaining.map((p) => ({
    code: p.code,
    title: p.title,
    type: p.type,
    pregnancyWeek: p.pregnancyWeek,
    outputFile: p.outputFile,
    publicUrl: p.publicUrl,
    prompt: p.prompt,
    negativePrompt: NEGATIVE_PROMPT,
    imageGenPromptEn: buildImageGenPromptEn(p),
  })),
};

writeFileSync(jsonOut, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
writeFileSync(mdOut, buildMarkdown(payload), 'utf8');
console.log(`OK ${remaining.length} ->\n  ${jsonOut}\n  ${mdOut}`);
