/**
 * 孕 1–27 周胎教内容（Phase B）：供 generate-prenatal-early-edu.mjs 合并输出。
 * 1–15 周每周 1 条；16–27 周每周 1–2 条。早孕期避免「刺激胎儿」表述。
 */

/** @type {Array<{ pregnancyWeek: number; theme: string; activities: Array<{ code: string; title: string; durationMin: number; steps: string[]; safetyNote: string }> }>} */
export const EARLY_WEEK_PLANS = [
  {
    pregnancyWeek: 1,
    theme: '照顾好自己的身心',
    activities: [
      {
        code: 'prenatal_edu_w01_rest',
        title: '早孕期休息仪式 5 分钟',
        durationMin: 5,
        steps: [
          '找安静角落坐下或侧卧，关闭刺眼屏幕',
          '做三次缓慢深呼吸，呼气略长于吸气',
          '告诉自己：此刻休息同样重要，不必赶进度',
        ],
        safetyNote: '若剧烈腹痛、阴道出血等，请立即就医，勿仅依赖休息。',
      },
    ],
  },
  {
    pregnancyWeek: 2,
    theme: '建立温和的孕期节奏',
    activities: [
      {
        code: 'prenatal_edu_w02_rhythm',
        title: '固定一件每日小仪式',
        durationMin: 4,
        steps: [
          '选一件可重复的小事：喝一杯温水、伸展 2 分钟、听一首短曲',
          '每天在同一时段完成即可，不必拉长',
          '记录今天身体感受一个词（可选）',
        ],
        safetyNote: '仪式以舒适为度；恶心、乏力严重时以减少负担为先。',
      },
    ],
  },
  {
    pregnancyWeek: 3,
    theme: '与伴侣保持温暖沟通',
    activities: [
      {
        code: 'prenatal_edu_w03_partner',
        title: '与伴侣分享今日感受',
        durationMin: 5,
        steps: [
          '用 3 分钟告诉对方：今天身体或情绪上的一件事',
          '可提出一个小需求，如「今晚我想早点睡」',
          '对方只需倾听，不必给解决方案',
        ],
        safetyNote: '沟通冲突时暂停，优先保证妈妈情绪稳定与休息。',
      },
    ],
  },
  {
    pregnancyWeek: 4,
    theme: '记录心情，不必完美',
    activities: [
      {
        code: 'prenatal_edu_w04_journal',
        title: '写三行心情笔记',
        durationMin: 5,
        steps: [
          '笔记本写：今天身体感受 / 一件小事 / 一句想对自己说的话',
          '写不完也没关系，一行也可以',
          '写完后合上本子，做两次深呼吸',
        ],
        safetyNote: '情绪持续低落或失眠加重，建议与产检医生沟通。',
      },
    ],
  },
  {
    pregnancyWeek: 5,
    theme: '用鼓励的话语陪伴自己',
    activities: [
      {
        code: 'prenatal_edu_w05_affirm',
        title: '轻声对自己说鼓励话',
        durationMin: 3,
        steps: [
          '选一句简短肯定语，如「我正在好好照顾自己」',
          '用平常音量对自己重复 3 遍，不必大声',
          '说完后休息片刻，喝几口温水',
        ],
        safetyNote: '无需贴腹或刻意「对宝宝说」，以妈妈放松为主。',
      },
    ],
  },
  {
    pregnancyWeek: 6,
    theme: '在休息中恢复精力',
    activities: [
      {
        code: 'prenatal_edu_w06_nap',
        title: '短时闭目养神',
        durationMin: 10,
        steps: [
          '侧卧或半躺，设温和闹钟 10–15 分钟',
          '闭眼放松肩颈，不必强迫自己入睡',
          '醒来先缓慢坐起，再活动',
        ],
        safetyNote: '头晕、心悸时先坐下休息，必要时咨询医生。',
      },
    ],
  },
  {
    pregnancyWeek: 7,
    theme: '短时舒缓音乐',
    activities: [
      {
        code: 'prenatal_edu_w07_music',
        title: '听 3 分钟舒缓音乐',
        durationMin: 3,
        steps: [
          '选择无突然强音的轻柔曲目',
          '音量与日常说话相当，不必贴近腹部',
          '专注呼吸，感到疲倦即可停止',
        ],
        safetyNote: '避免戴耳机长时间高分贝；恶心时可暂停。',
      },
    ],
  },
  {
    pregnancyWeek: 8,
    theme: '应对早孕不适，放慢脚步',
    activities: [
      {
        code: 'prenatal_edu_w08_slow',
        title: '放慢进食与起身节奏',
        durationMin: 5,
        steps: [
          '起床先在床边坐 30 秒再站立',
          '少量多餐，避免空腹过久',
          '今日减少一项非必要家务，把时间留给休息',
        ],
        safetyNote: '频繁呕吐、无法进食进水，请按医嘱处理脱水风险。',
      },
    ],
  },
  {
    pregnancyWeek: 9,
    theme: '午间补充精力',
    activities: [
      {
        code: 'prenatal_edu_w09_midday',
        title: '午间放松 8 分钟',
        durationMin: 8,
        steps: [
          '午饭后 30 分钟再躺下，避免立即平躺',
          '闭眼听轻音乐或自然白噪音',
          '双脚垫高更舒适，醒来缓慢活动',
        ],
        safetyNote: '胃灼热明显时可半坐休息，遵医嘱用药。',
      },
    ],
  },
  {
    pregnancyWeek: 10,
    theme: '轻声朗读，安定情绪',
    activities: [
      {
        code: 'prenatal_edu_w10_read',
        title: '朗读一页喜欢的文字',
        durationMin: 5,
        steps: [
          '选诗歌、散文或育儿科普中的一小段',
          '语速放慢，在安静环境朗读即可',
          '读不完一页可只读两段',
        ],
        safetyNote: '以妈妈眼睛舒适为前提，避免疲劳用眼。',
      },
    ],
  },
  {
    pregnancyWeek: 11,
    theme: '家庭小事里的安全感',
    activities: [
      {
        code: 'prenatal_edu_w11_family',
        title: '与家人分享一件小事',
        durationMin: 4,
        steps: [
          '告诉伴侣或家人：今天想吃/想休息/需要陪伴的一项',
          '也可一起整理一个角落，营造温馨环境',
          '结束后互相道谢一句即可',
        ],
        safetyNote: '避免争吵与尖锐噪音环境，情绪刺激过大时暂停。',
      },
    ],
  },
  {
    pregnancyWeek: 12,
    theme: '肩颈与腰背放松',
    activities: [
      {
        code: 'prenatal_edu_w12_stretch',
        title: '温和肩颈拉伸 4 分钟',
        durationMin: 4,
        steps: [
          '坐姿，肩峰向后绕环 5 次，动作缓慢',
          '颈部左右侧屈各停留 10 秒，不强行后仰',
          '配合深呼吸，感到牵拉即可停止',
        ],
        safetyNote: '禁止猛力扭转、倒立或压迫腹部动作。',
      },
    ],
  },
  {
    pregnancyWeek: 13,
    theme: '哼唱熟悉的旋律',
    activities: [
      {
        code: 'prenatal_edu_w13_hum',
        title: '哼唱熟悉小调 4 分钟',
        durationMin: 4,
        steps: [
          '选一首你熟悉的儿歌或老歌哼唱',
          '音量轻柔，节奏稳定即可',
          '哼完休息，喝几口温水',
        ],
        safetyNote: '不必刻意贴腹；喉咙不适时改做安静休息。',
      },
    ],
  },
  {
    pregnancyWeek: 14,
    theme: '写下期待，放下焦虑',
    activities: [
      {
        code: 'prenatal_edu_w14_hope',
        title: '写一句对未来的期待',
        durationMin: 5,
        steps: [
          '写下希望宝宝出生后家庭里的一件小事',
          '再写一句想送给自己的话',
          '合上本子，做三次缓慢呼吸',
        ],
        safetyNote: '焦虑持续影响睡眠与进食，请寻求专业支持或产检沟通。',
      },
    ],
  },
  {
    pregnancyWeek: 15,
    theme: '为产检做轻量准备',
    activities: [
      {
        code: 'prenatal_edu_w15_prepare',
        title: '整理下次产检问题清单',
        durationMin: 5,
        steps: [
          '列出 2–3 个想问医生的问题（症状、用药、运动等）',
          '备好产检本与既往报告位置',
          '与伴侣确认是否陪同及交通安排',
        ],
        safetyNote: '本活动不能替代产检；异常症状请及时就医。',
      },
    ],
  },
  {
    pregnancyWeek: 16,
    theme: '感受身体的新变化',
    activities: [
      {
        code: 'prenatal_edu_w16_music',
        title: '固定一首安慰曲 4 分钟',
        durationMin: 4,
        steps: [
          '选一首轻柔曲目，本周重复聆听 2 次',
          '坐姿或侧卧，音量适中',
          '留意自己是否更放松，不必记录效果',
        ],
        safetyNote: '避免长时间高音量；不适时立即停止。',
      },
      {
        code: 'prenatal_edu_w16_talk',
        title: '对宝宝轻声问候 2 分钟',
        durationMin: 2,
        steps: [
          '用平稳语气说简短问候，如「你好呀」',
          '每天一次即可，不必连续不停',
          '以妈妈状态舒适为前提',
        ],
        safetyNote: '早中期胎动个体差异大，勿因未感受到胎动而焦虑。',
      },
    ],
  },
  {
    pregnancyWeek: 17,
    theme: '稳定情绪的声音陪伴',
    activities: [
      {
        code: 'prenatal_edu_w17_read',
        title: '朗读短诗或故事开头',
        durationMin: 5,
        steps: [
          '选 8–12 行文字朗读，语速放慢',
          '可在安静傍晚进行',
          '读完后休息，不必追求「宝宝是否听到」',
        ],
        safetyNote: '朗读时避免憋气或过度用力发声。',
      },
    ],
  },
  {
    pregnancyWeek: 18,
    theme: '轻柔声音的日常陪伴',
    activities: [
      {
        code: 'prenatal_edu_w18_music',
        title: '日常背景轻音乐 5 分钟',
        durationMin: 5,
        steps: [
          '做家务或休息时播放轻柔背景乐',
          '音量低于电视新闻声',
          '感到烦躁即可关掉，改安静休息',
        ],
        safetyNote: '避免戴耳机贴腹；噪音环境不宜强行胎教。',
      },
      {
        code: 'prenatal_edu_w18_breath',
        title: '配合音乐的慢呼吸',
        durationMin: 3,
        steps: [
          '吸气 4 拍、呼气 6 拍，重复 5 轮',
          '肩胸放松，不必屏气',
          '头晕时改为自然呼吸',
        ],
        safetyNote: '气短、胸闷请停止并咨询医生。',
      },
    ],
  },
  {
    pregnancyWeek: 19,
    theme: '伴侣参与的小仪式',
    activities: [
      {
        code: 'prenatal_edu_w19_partner',
        title: '伴侣 3 分钟陪伴说话',
        durationMin: 3,
        steps: [
          '邀请伴侣用平稳声线分享今日一件小事',
          '妈妈可闭眼倾听，手轻放腹部（可选）',
          '结束后互相感谢，避免争论话题',
        ],
        safetyNote: '腹部不适或宫缩感时停止触摸，优先休息。',
      },
    ],
  },
  {
    pregnancyWeek: 20,
    theme: '半孕期的放松时光',
    activities: [
      {
        code: 'prenatal_edu_w20_breath',
        title: '半卧位腹式呼吸 5 分钟',
        durationMin: 5,
        steps: [
          '半卧，一手胸一手腹，感受腹式呼吸',
          '吸气腹部轻鼓，呼气缓慢放松',
          '可闭眼，缓解腰背紧张',
        ],
        safetyNote: '平卧头晕改左侧卧；不适时停止。',
      },
      {
        code: 'prenatal_edu_w20_music',
        title: '哼唱固定摇篮曲',
        durationMin: 4,
        steps: [
          '哼唱本周固定的一首轻柔曲子',
          '节奏稳定，不必唱完整首',
          '完成后记录今日心情即可',
        ],
        safetyNote: '音量适中，避免长时间高分贝。',
      },
    ],
  },
  {
    pregnancyWeek: 21,
    theme: '朗读与自我安抚',
    activities: [
      {
        code: 'prenatal_edu_w21_read',
        title: '朗读喜欢的段落 5 分钟',
        durationMin: 5,
        steps: [
          '选散文、童话或科普中的一段',
          '语速放慢，关键词句可重复一遍',
          '也可让伴侣代读，妈妈休息倾听',
        ],
        safetyNote: '眼睛疲劳时改听音频或休息，勿勉强。',
      },
    ],
  },
  {
    pregnancyWeek: 22,
    theme: '轻缓的腹部触摸',
    activities: [
      {
        code: 'prenatal_edu_w22_touch',
        title: '轻柔抚触 4 分钟',
        durationMin: 4,
        steps: [
          '手掌轻放腹部，缓慢画小圈',
          '力度以舒适为准，不按压',
          '若感受到活动，可轻声问候一句',
        ],
        safetyNote: '禁止拍打、快速揉搓；宫缩频繁时停止。',
      },
      {
        code: 'prenatal_edu_w22_talk',
        title: '胎动时简短回应',
        durationMin: 2,
        steps: [
          '感受到活动时，用平稳语气说简短话',
          '重复同一句话即可，不必拉长',
          '活动减少或消失按产检要求就医',
        ],
        safetyNote: '勿因追求「互动」而过度刺激腹部。',
      },
    ],
  },
  {
    pregnancyWeek: 23,
    theme: '熟悉声音的安心感',
    activities: [
      {
        code: 'prenatal_edu_w23_music',
        title: '巩固一首熟悉曲目',
        durationMin: 5,
        steps: [
          '继续播放孕 16 周以来固定的安慰曲',
          '本周至少聆听 2 次，每次不超过 10 分钟',
          '安静环境中进行，配合放松呼吸',
        ],
        safetyNote: '避免整夜播放；不适时立即停止。',
      },
    ],
  },
  {
    pregnancyWeek: 24,
    theme: '呼吸放松入门',
    activities: [
      {
        code: 'prenatal_edu_w24_breath',
        title: '侧卧腹式呼吸 5 分钟',
        durationMin: 5,
        steps: [
          '左侧卧，膝间夹枕更舒适',
          '鼻吸口呼，呼气略长',
          '关注肩颈放松，不追求深呼吸幅度',
        ],
        safetyNote: '妊娠糖尿病或高血压请遵医嘱调整活动强度。',
      },
    ],
  },
  {
    pregnancyWeek: 25,
    theme: '写给宝宝的一行字',
    activities: [
      {
        code: 'prenatal_edu_w25_note',
        title: '写给宝宝的一句话',
        durationMin: 5,
        steps: [
          '在本子上写一句想对宝宝说的话',
          '可轻声读一遍，也可只写不读',
          '不必分享他人，保存或撕掉均可',
        ],
        safetyNote: '情绪起伏大时优先休息，必要时寻求支持。',
      },
      {
        code: 'prenatal_edu_w25_music',
        title: '读后听 3 分钟轻音乐',
        durationMin: 3,
        steps: [
          '写完话后播放轻柔音乐',
          '闭眼休息，自然呼吸',
          '感到困倦可顺势小睡',
        ],
        safetyNote: '避免戴耳机贴腹高音量播放。',
      },
    ],
  },
  {
    pregnancyWeek: 26,
    theme: '家庭共同参与',
    activities: [
      {
        code: 'prenatal_edu_w26_partner',
        title: '伴侣低声说话 4 分钟',
        durationMin: 4,
        steps: [
          '伴侣在旁用平稳声线说话或朗读',
          '内容可为日常分享，避免争吵',
          '妈妈以舒适姿势倾听即可',
        ],
        safetyNote: '尖锐噪音、争吵环境不利于放松，请暂停。',
      },
    ],
  },
  {
    pregnancyWeek: 27,
    theme: '晚间舒缓仪式',
    activities: [
      {
        code: 'prenatal_edu_w27_evening',
        title: '睡前舒缓三步',
        durationMin: 8,
        steps: [
          '洗漱后做 3 轮慢呼吸',
          '播放固定轻柔音乐 5 分钟',
          '关灯前轻声说晚安，准备入睡',
        ],
        safetyNote: '失眠持续请与产检医生讨论，勿自行用药。',
      },
      {
        code: 'prenatal_edu_w27_touch',
        title: '睡前轻抚腹部',
        durationMin: 3,
        steps: [
          '侧卧，手掌轻放腹部 1–2 分钟',
          '配合缓慢呼吸，不按压',
          '不适或宫缩感时立即停止',
        ],
        safetyNote: '以睡眠休息为优先，不必完成全部步骤。',
      },
    ],
  },
];
