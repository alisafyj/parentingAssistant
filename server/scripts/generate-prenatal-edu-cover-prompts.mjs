/**
 * 从胎教内容包生成全量封面 AI 提示词 JSON。
 * 用法：node server/scripts/generate-prenatal-edu-cover-prompts.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coverImageForCode } from './prenatal-edu-cover-utils.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '../..');
const contentPath = join(root, 'server/content/prenatal/prenatal-early-edu.by-week.json');
const outPath = join(root, 'server/content/prenatal/prenatal-edu-cover-prompts.json');

const NEGATIVE =
  '不要写实摄影、裸露腹部特写、医疗仪器、医院场景、刺眼强光、大声喇叭、水印、任何文字、Logo、畸形五官、五官错位、变形脸、多余手指、肢体扭曲、比例失调、恐怖或惊悚元素';

/** 按 type 的默认场景（再叠加标题关键词） */
const TYPE_SCENE = {
  music:
    '温馨客厅，准妈妈舒适靠坐或侧卧，身旁小型蓝牙音箱或唱片机，几条柔和音符与浅色声波，音量轻柔，暖米色与淡粉配色',
  language:
    '温馨客厅，准妈妈手持打开的故事书或诗集轻声朗读，侧脸微笑，书页简约插画风格，浅蓝与米色',
  interaction:
    '温馨客厅米色沙发，准妈妈靠坐或侧卧闭目养神，旁有温水杯与薄毯，双手自然放膝或扶杯，宁静放松',
  mindfulness:
    '温馨客厅沙发，准妈妈靠坐做缓慢深呼吸，旁有温水杯与小盆栽、柔和台灯，双手简单清晰，放松肩颈',
  prepare:
    '温馨居家桌面，待产收纳袋、婴儿小衣物与清单卡片整齐摆放，准备迎接宝宝，无医院元素',
  partner:
    '温馨客厅，准妈妈与伴侣并排沙发轻声交谈或相视微笑，温暖陪伴，中景侧面，简约可爱五官',
};

function inferScene(type, title) {
  const hay = `${title}`;
  if (/音乐|哼唱|摇篮|曲目|曲/.test(hay)) {
    return TYPE_SCENE.music;
  }
  if (/朗读|说话|问候|语言|读|讲|故事|文字/.test(hay)) {
    return TYPE_SCENE.language;
  }
  if (/待产|整理|入院|包|路线|准备|清单|物品/.test(hay)) {
    return TYPE_SCENE.prepare;
  }
  if (/伴侣|家人|爸爸|分享感受|陪伴/.test(hay)) {
    return TYPE_SCENE.partner;
  }
  if (/呼吸|放松|笔记|日记|_journal|养神|午睡|休息|拉伸|伸展|冥想|平静|信号|抚触/.test(hay)) {
    return TYPE_SCENE.mindfulness;
  }
  if (/触摸|胎动|回应|触摸|摸|触/.test(hay)) {
    return '温馨居家，准妈妈轻抚腹部侧面中景（衣物遮盖、非特写），温柔微笑，柔和光线';
  }
  return TYPE_SCENE[type] ?? TYPE_SCENE.interaction;
}

/** 与 prenatal-edu-cover-prompts.sample.json（w28 示例）同结构 */
function buildPrompt(activity, pregnancyWeek) {
  const scene = inferScene(activity.type, activity.title);
  return `温暖柔和的马卡龙色系扁平矢量插画，圆润造型，中式育儿 App 温馨风格，非写实。场景：${scene}。活动主题「${activity.title}」——孕 ${pregnancyWeek} 周温和胎教，放松肩颈、自然呼吸。构图 3:2 横图，人物中景侧身或靠坐，面部简约可爱不过分写实，五官端正对称，肢体比例正常，无文字无 Logo。`;
}

const content = JSON.parse(readFileSync(contentPath, 'utf8'));
const prompts = [];

for (const week of content.items ?? []) {
  for (const activity of week.activities ?? []) {
    if (!activity.code) {
      continue;
    }
    const outputFile = `client/src/assets/content/prenatal/edu/${activity.code}.png`;
    prompts.push({
      code: activity.code,
      title: activity.title,
      type: activity.type,
      pregnancyWeek: week.pregnancyWeek,
      outputFile,
      publicUrl: coverImageForCode(activity.code),
      prompt: buildPrompt(activity, week.pregnancyWeek),
      negativePrompt: NEGATIVE,
    });
  }
}

const payload = {
  version: 'prenatal-edu-cover-v2',
  styleBase:
    '温暖柔和的马卡龙色系扁平矢量插画，圆润造型，中式育儿 App 温馨风格，非写实。孕期胎教活动列表封面，1:1 方图，干净浅色背景，无文字无 Logo。',
  negativePrompt: NEGATIVE,
  total: prompts.length,
  prompts,
};

writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Wrote ${prompts.length} prompts → ${outPath}`);
