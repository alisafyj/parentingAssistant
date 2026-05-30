/**
 * 生成孕 1–40 周胎教内容包 JSON（运营可在此基础上润色后 reviewStatus=approved）。
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EARLY_WEEK_PLANS } from './prenatal-early-edu-weeks-1-27.mjs';
import { coverImageForCode } from './prenatal-edu-cover-utils.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, '../content/prenatal/prenatal-early-edu.by-week.json');

const SOURCE = 'ACOG / NHS / WHO 公开资料改写 · 胎教科普';

function inferType(activity) {
  const hay = `${activity.code} ${activity.title}`.toLowerCase();
  if (
    hay.includes('partner') ||
    hay.includes('伴侣') ||
    hay.includes('家人') ||
    hay.includes('爸爸')
  ) {
    return 'partner';
  }
  if (
    hay.includes('bag') ||
    hay.includes('ready') ||
    hay.includes('待产') ||
    hay.includes('整理') ||
    hay.includes('入院')
  ) {
    return 'prepare';
  }
  if (
    hay.includes('breath') ||
    hay.includes('呼吸') ||
    hay.includes('放松') ||
    hay.includes('journal')
  ) {
    return 'mindfulness';
  }
  if (
    hay.includes('music') ||
    hay.includes('音乐') ||
    hay.includes('哼唱') ||
    hay.includes('摇篮')
  ) {
    return 'music';
  }
  if (
    hay.includes('read') ||
    hay.includes('talk') ||
    hay.includes('words') ||
    hay.includes('朗读') ||
    hay.includes('说话') ||
    hay.includes('问候')
  ) {
    return 'language';
  }
  return 'interaction';
}

function buildAiPrompt(pregnancyWeek, title) {
  return `我想了解孕 ${pregnancyWeek} 周胎教活动「${title}」的做法与安全注意事项，请给科普参考。`;
}

function coverImageForType(type) {
  return `/assets/content/prenatal/edu/cover-${type}.png`;
}

/** 孕 28–40 周：每周 2–4 条活动 */
const LATE_WEEK_PLANS = [
  {
    pregnancyWeek: 28,
    theme: '建立温和的声音节奏',
    activities: [
      {
        code: 'prenatal_edu_w28_music',
        title: '轻柔音乐 5 分钟',
        durationMin: 5,
        steps: [
          '选择节奏舒缓、无突然强音的曲目',
          '音量保持在日常说话声以下，不必贴近腹部',
          '放松肩颈，自然呼吸，感到疲倦即可停止',
        ],
        safetyNote: '避免戴耳机贴腹播放或长时间高音量。',
      },
      {
        code: 'prenatal_edu_w28_talk',
        title: '胎动时轻声问候',
        durationMin: 3,
        steps: [
          '感受到胎动后，用平稳语气说简短问候',
          '可重复同一句话，不必刻意拉长',
          '若胎动突然减少或消失，请按产检要求联系医生',
        ],
        safetyNote: '胎教以舒适为原则，勿因追求效果而过度刺激。',
      },
    ],
  },
  {
    pregnancyWeek: 29,
    theme: '回应宝宝的活动时刻',
    activities: [
      {
        code: 'prenatal_edu_w29_respond',
        title: '触摸与轻声回应 4 分钟',
        durationMin: 4,
        steps: [
          '在宝宝活动的一侧腹部轻放手掌，力度轻柔',
          '配合低声说话或哼唱，不必连续不停',
          '如不适或宫缩频繁，立即停止并休息',
        ],
        safetyNote: '避免用力按压或快速拍打腹部。',
      },
      {
        code: 'prenatal_edu_w29_read',
        title: '朗读一小段短文',
        durationMin: 5,
        steps: [
          '选一段喜欢的散文、诗歌或故事开头',
          '语速放慢，在安静环境朗读即可',
          '也可让家人轮流读，保持轻松氛围',
        ],
        safetyNote: '无需固定时段，以妈妈状态良好为前提。',
      },
    ],
  },
  {
    pregnancyWeek: 30,
    theme: '亲子声音与放松',
    activities: [
      {
        code: 'prenatal_edu_w30_breath',
        title: '腹式呼吸放松 5 分钟',
        durationMin: 5,
        steps: [
          '舒适坐姿或侧卧，一手放胸部、一手放腹部',
          '吸气时感受腹部轻轻鼓起，呼气缓慢放松',
          '可闭眼配合轻柔音乐，缓解腰背紧张',
        ],
        safetyNote: '若头晕、气短，改为普通休息，必要时咨询医生。',
      },
      {
        code: 'prenatal_edu_w30_partner',
        title: '家人低声说话 3 分钟',
        durationMin: 3,
        steps: [
          '邀请伴侣或家人在旁用平稳声线说话',
          '内容可为日常分享，避免争吵或尖锐噪音',
          '结束后可记录今日胎动感受（非医疗记录）',
        ],
        safetyNote: '家庭氛围轻松即可，不必刻意“上课”。',
      },
      {
        code: 'prenatal_edu_w30_music',
        title: '固定一首摇篮曲',
        durationMin: 4,
        steps: [
          '选一首常听的轻柔曲子作为“熟悉声音”',
          '本周重复聆听 2–3 次，每次不超过 10 分钟',
          '出生后也可继续播放，帮助安抚（个体差异存在）',
        ],
        safetyNote: '音量适中，勿整夜持续高分贝播放。',
      },
    ],
  },
  {
    pregnancyWeek: 31,
    theme: '稳定情绪的小仪式',
    activities: [
      {
        code: 'prenatal_edu_w31_journal',
        title: '写给宝宝的一句话',
        durationMin: 5,
        steps: [
          '用笔记本写下想对宝宝说的一句话',
          '可朗读一遍，不必分享他人',
          '记录日期，作为孕期纪念',
        ],
        safetyNote: '情绪起伏较大时，可暂停并寻求家人支持。',
      },
      {
        code: 'prenatal_edu_w31_stretch',
        title: '温和伸展配合呼吸',
        durationMin: 6,
        steps: [
          '在医生允许的活动范围内做肩颈、侧腰轻柔伸展',
          '每个动作保持呼吸 3–4 次，不憋气',
          '伸展后可在安静处静坐 2 分钟',
        ],
        safetyNote: '有早产风险或医嘱限制者，请遵医嘱减少活动。',
      },
    ],
  },
  {
    pregnancyWeek: 32,
    theme: '待产前的安心陪伴',
    activities: [
      {
        code: 'prenatal_edu_w32_bag',
        title: '待产包整理时的轻声陪伴',
        durationMin: 5,
        steps: [
          '整理待产物品时，可轻声介绍物品名称',
          '保持动作轻缓，避免情绪焦虑时强行胎教',
          '整理完可休息，对照医院清单查漏补缺',
        ],
        safetyNote: '整理劳累时以休息为先，勿长时间站立。',
      },
      {
        code: 'prenatal_edu_w32_music',
        title: '午间休息音乐',
        durationMin: 8,
        steps: [
          '午间或晚间选 8 分钟内轻柔音乐',
          '侧卧或半躺，关注身体是否舒适',
          '若难以入睡也无需强求，闭目养神即可',
        ],
        safetyNote: '睡眠姿势请遵循医生与产检建议。',
      },
    ],
  },
  {
    pregnancyWeek: 33,
    theme: '家庭共同参与',
    activities: [
      {
        code: 'prenatal_edu_w33_partner',
        title: '伴侣抚摸与说话 5 分钟',
        durationMin: 5,
        steps: [
          '伴侣洗净双手，在腹部轻轻停留并说话',
          '话题可为期待与鼓励，避免紧张争论',
          '妈妈感到不适可随时叫停',
        ],
        safetyNote: '他人抚摸需征得妈妈同意，力度宜轻。',
      },
      {
        code: 'prenatal_edu_w33_count',
        title: '安静感受胎动 10 分钟',
        durationMin: 10,
        steps: [
          '在相对固定时段静坐，注意胎动节奏',
          '仅作日常感受记录，不替代医生胎动计数要求',
          '若明显变少，请按产检指引联系医生',
        ],
        safetyNote: '本活动为放松观察，不能替代医疗评估。',
      },
    ],
  },
  {
    pregnancyWeek: 34,
    theme: '熟悉的声音与休息',
    activities: [
      {
        code: 'prenatal_edu_w34_review',
        title: '回顾常听的曲目',
        durationMin: 5,
        steps: [
          '播放孕期常听的 1–2 首轻柔音乐',
          '观察自己是否放松，不必观察“宝宝反应”',
          '可配合泡脚或热敷缓解下肢酸胀（注意温度）',
        ],
        safetyNote: '热敷腹部需避免高温，遵医嘱。',
      },
      {
        code: 'prenatal_edu_w34_read',
        title: '新生儿护理科普阅读',
        durationMin: 8,
        steps: [
          '阅读一篇可靠来源的新生儿护理科普',
          '如洗澡、换尿布、安全睡眠环境等',
          '有疑问记录，产检或产后咨询专业人员',
        ],
        safetyNote: '科普阅读不能替代医护指导。',
      },
    ],
  },
  {
    pregnancyWeek: 35,
    theme: '期待与放松并存',
    activities: [
      {
        code: 'prenatal_edu_w35_visualize',
        title: '想象见面时刻 4 分钟',
        durationMin: 4,
        steps: [
          '闭眼想象宝宝出生后与家人的温馨画面',
          '配合缓慢呼吸，避免紧张细节',
          '若焦虑加重，转为听音乐或与家人倾诉',
        ],
        safetyNote: '持续焦虑可寻求专业心理支持资源。',
      },
      {
        code: 'prenatal_edu_w35_talk',
        title: '介绍家庭成员',
        durationMin: 3,
        steps: [
          '轻声介绍即将见面的家人称呼',
          '语气平和，不必对着腹部高声喊叫',
          '可展示家人照片作为轻松话题',
        ],
        safetyNote: '保持环境安静，避免惊吓性噪音。',
      },
    ],
  },
  {
    pregnancyWeek: 36,
    theme: '入盆周的安静陪伴',
    activities: [
      {
        code: 'prenatal_edu_w36_rest',
        title: '侧卧休息与轻音乐',
        durationMin: 10,
        steps: [
          '左侧卧或医生推荐姿势休息',
          '播放低音量轻音乐，关注呼吸',
          '下肢可垫枕减轻压迫感',
        ],
        safetyNote: '出现规律腹痛、出血、破水请及时就医。',
      },
      {
        code: 'prenatal_edu_w36_route',
        title: '入院路线默念预习',
        durationMin: 5,
        steps: [
          '与家人默念入院交通与联系人',
          '不在驾驶时分心，仅作静态复习',
          '确认待产包与证件位置',
        ],
        safetyNote: '出行安全优先，勿疲劳驾车。',
      },
    ],
  },
  {
    pregnancyWeek: 37,
    theme: '足月准备的温柔对话',
    activities: [
      {
        code: 'prenatal_edu_w37_lullaby',
        title: '哼唱固定旋律',
        durationMin: 5,
        steps: [
          '哼唱孕期常用的短旋律或儿歌',
          '不必追求音准，放松即可',
          '可录音留存，产后偶尔播放',
        ],
        safetyNote: '产后播放音量亦宜适中。',
      },
      {
        code: 'prenatal_edu_w37_feeding',
        title: '喂养方式科普预习',
        durationMin: 8,
        steps: [
          '了解母乳与配方奶的基础科普信息',
          '记录个人疑问，产检时咨询',
          '与伴侣讨论产后支持分工',
        ],
        safetyNote: '具体喂养方案请遵医嘱与哺乳指导。',
      },
    ],
  },
  {
    pregnancyWeek: 38,
    theme: '临产信号的心理预习',
    activities: [
      {
        code: 'prenatal_edu_w38_signs',
        title: '复习临产科普要点',
        durationMin: 8,
        steps: [
          '阅读可靠来源关于规律宫缩、破水、见红的科普',
          '记住何时需要联系医院（按产检告知）',
          '与伴侣确认夜间联系与出行方案',
        ],
        safetyNote: '出现紧急症状请立即就医，勿自行判断延误。',
      },
      {
        code: 'prenatal_edu_w38_calm',
        title: '平静呼吸练习',
        durationMin: 5,
        steps: [
          '鼻吸口呼，节奏放慢',
          '想象呼气带走紧张，不必憋气',
          '每天可练习 1–2 次，每次数分钟',
        ],
        safetyNote: '练习时如宫缩明显，请停止并咨询医生。',
      },
    ],
  },
  {
    pregnancyWeek: 39,
    theme: '迎接见面的倒数时光',
    activities: [
      {
        code: 'prenatal_edu_w39_voice',
        title: '录制一段问候语音',
        durationMin: 3,
        steps: [
          '用手机录 30–60 秒温和问候',
          '内容为期待与关爱，无需完美',
          '可留给产后播放，也可仅作纪念',
        ],
        safetyNote: '录制仅为家庭纪念，非医疗用途。',
      },
      {
        code: 'prenatal_edu_w39_touch',
        title: '轻抚腹部休息',
        durationMin: 5,
        steps: [
          '手掌轻放腹部，配合深呼吸',
          '感受宝宝活动，不过度解读',
          '疲倦时以睡眠休息为主',
        ],
        safetyNote: '睡眠充足比完成胎教更重要。',
      },
    ],
  },
  {
    pregnancyWeek: 40,
    theme: '随时准备的安全陪伴',
    activities: [
      {
        code: 'prenatal_edu_w40_ready',
        title: '待产状态自检（非医疗）',
        durationMin: 5,
        steps: [
          '确认待产包、证件、充电器是否在位',
          '与家人再次确认联系人与交通',
          '保持手机畅通，减少远行',
        ],
        safetyNote: '超过预产期或胎动异常，按医嘱复诊。',
      },
      {
        code: 'prenatal_edu_w40_music',
        title: '最后一周轻柔音乐',
        durationMin: 5,
        steps: [
          '播放最熟悉的一首轻柔音乐',
          '在舒适姿势下放松即可',
          '随时准备好联系医院，不必焦虑',
        ],
        safetyNote: '胎教不能促进分娩，异常情况请就医。',
      },
      {
        code: 'prenatal_edu_w40_words',
        title: '出生后的第一句期待',
        durationMin: 3,
        steps: [
          '轻声说出希望宝宝出生后听到的第一句话',
          '语气温柔，给自己积极暗示',
          '完成后安心休息，保存体力',
        ],
        safetyNote: '以身体信号为准，不适时停止一切胎教活动。',
      },
    ],
  },
];

const ALL_WEEK_PLANS = [...EARLY_WEEK_PLANS, ...LATE_WEEK_PLANS].sort(
  (a, b) => a.pregnancyWeek - b.pregnancyWeek,
);

if (ALL_WEEK_PLANS.length !== 40) {
  throw new Error(
    `期望 40 周内容，当前 ${ALL_WEEK_PLANS.length} 周（请检查 1–27 与 28–40 是否重复/缺失）`,
  );
}

const payload = {
  version: 'prenatal-early-edu-v1',
  contentVersion: 'edu-1-40',
  defaultSourceName: SOURCE,
  items: ALL_WEEK_PLANS.map((week) => ({
    pregnancyWeek: week.pregnancyWeek,
    theme: week.theme,
    themeDescription: `本周主题：${week.theme}。用几分钟完成一条即可，舒适为先、无需打卡。`,
    sourceName: SOURCE,
    reviewStatus: 'approved',
    activities: week.activities.map((activity) => {
      const type = inferType(activity);
      return {
        ...activity,
        type,
        coverImage: coverImageForCode(activity.code),
        aiPrompt: buildAiPrompt(week.pregnancyWeek, activity.title),
        partnerFriendly: type === 'partner',
      };
    }),
  })),
};

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Wrote ${outPath} (${payload.items.length} weeks)`);
