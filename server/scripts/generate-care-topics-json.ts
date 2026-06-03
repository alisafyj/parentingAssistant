/**
 * 生成 care-topics.phase1.json（baby ≥20、maternal ≥15）。
 * 运行：npx ts-node -r tsconfig-paths/register scripts/generate-care-topics-json.ts
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface Section {
  heading: string;
  body: string;
}

interface TopicSeed {
  code: string;
  audience: 'baby' | 'maternal';
  category: string;
  title: string;
  summary: string;
  minWeek?: number;
  maxWeek?: number;
  minPregnancyWeek?: number;
  maxPregnancyWeek?: number;
  priority: number;
  sections: Section[];
  safetyNotes: string[];
  relatedGameCodes?: string[];
  relatedAiPrompt?: string;
}

const DISCLAIMER =
  '本工具仅提供健康科普信息，不构成医疗建议或诊断。';

function baby(
  code: string,
  category: string,
  title: string,
  summary: string,
  minWeek: number,
  maxWeek: number,
  priority: number,
  sections: Section[],
  safetyNotes: string[],
  relatedGameCodes?: string[],
): TopicSeed {
  return {
    code,
    audience: 'baby',
    category,
    title,
    summary,
    minWeek,
    maxWeek,
    priority,
    sections,
    safetyNotes,
    relatedGameCodes,
    relatedAiPrompt: `请结合宝宝当前周龄，说明「${title}」的居家照护要点与何时需要就医。`,
  };
}

function maternal(
  code: string,
  category: string,
  title: string,
  summary: string,
  minPw: number,
  maxPw: number,
  priority: number,
  sections: Section[],
  safetyNotes: string[],
): TopicSeed {
  return {
    code,
    audience: 'maternal',
    category,
    title,
    summary,
    minPregnancyWeek: minPw,
    maxPregnancyWeek: maxPw,
    priority,
    sections,
    safetyNotes,
    relatedAiPrompt: `请结合当前孕周，说明「${title}」的注意事项，并提醒何时咨询产检医生。`,
  };
}

const topics: TopicSeed[] = [
  baby(
    'care_baby_gas_relief',
    'soothing',
    '肠胀气居家缓解',
    '傍晚哭闹、肚子鼓、放屁多时可尝试的安抚与排气方法。',
    0,
    16,
    100,
    [
      {
        heading: '常见表现',
        body: '宝宝可能表现为阵发性哭闹、小脸涨红、双腿蜷向肚子、放屁增多。多与肠道未成熟、吞入空气有关，多数会随周龄逐渐缓解。',
      },
      {
        heading: '居家安抚',
        body: '可在宝宝清醒、状态平稳时尝试：竖抱拍嗝、温和顺时针摩腹、包裹安抚。保持环境安静、避免过度刺激。',
      },
      {
        heading: '排气操（参考步骤）',
        body: '1）让宝宝仰卧，握住脚踝轻轻屈膝压向腹部，停留 2–3 秒再放松，重复 4–6 次。2）单腿交替向腹部轻压。3）顺时针摩腹 1–2 分钟。动作需轻柔，若宝宝抗拒应停止。',
      },
    ],
    [
      '若持续呕吐、便血、发热、精神差或哭闹无法安抚，请及时就医。',
      '早产儿、有特殊疾病史者，操作前建议咨询医生。',
    ],
    ['gross_leg_bicycle_w008_w028'],
  ),
  baby(
    'care_baby_evening_fuss',
    'soothing',
    '黄昏闹怎么应对',
    '傍晚固定时段哭闹的常见原因与安抚思路。',
    0,
    12,
    80,
    [
      {
        heading: '可能原因',
        body: '傍晚皮质醇波动、过度疲劳、饥饿或胀气叠加，都可能让宝宝更难安抚，并不一定代表喂养失败。',
      },
      {
        heading: '建议做法',
        body: '提前 30 分钟进入安静流程：调暗灯光、减少访客、尝试包裹、白噪音、肌肤接触。记录几天哭闹时段，便于与医生沟通。',
      },
    ],
    ['若哭闹伴随呕吐、发热、皮疹或嗜睡，请就医。'],
  ),
  baby(
    'care_baby_touch_calm',
    'soothing',
    '抚触与包裹安抚',
    '通过肌肤接触与适度包裹帮助宝宝安定。',
    0,
    24,
    70,
    [
      {
        heading: '肌肤接触',
        body: '清醒时进行简短抚触或袋鼠式怀抱，有助于调节情绪与睡眠，注意支持头颈、避免遮挡口鼻。',
      },
      {
        heading: '包裹注意',
        body: '包裹应允许髋部自然屈曲，胸口不宜过紧；睡眠时遵循仰睡、硬质床垫、无松软被褥。',
      },
    ],
    ['包裹过紧、过热或口鼻被遮挡会增加风险，请随时调整。'],
  ),
  baby(
    'care_baby_spit_up',
    'feeding_care',
    '吐奶怎么处理',
    '区分生理性溢奶与需要就医的情况。',
    0,
    20,
    85,
    [
      {
        heading: '生理性溢奶',
        body: '喂奶后少量奶液从嘴角流出较常见，宝宝精神好、体重增长正常时，多与胃食管未成熟有关。',
      },
      {
        heading: '护理要点',
        body: '喂奶后竖抱拍嗝 10–15 分钟，避免立即平躺或剧烈晃动；可尝试少量多次喂养。',
      },
    ],
    ['喷射性呕吐、带血、体重不增或拒奶，请尽快就医。'],
  ),
  baby(
    'care_baby_burp',
    'feeding_care',
    '拍嗝要点',
    '减少吞气与吐奶的拍嗝方法。',
    0,
    16,
    75,
    [
      {
        heading: '时机',
        body: '母乳可在一侧结束后拍嗝；瓶喂可在喝一半时与结束各拍一次。',
      },
      {
        heading: '姿势',
        body: '竖抱让下巴靠肩，空心掌由下至上轻拍；也可让宝宝趴在大腿或前臂上短时拍嗝，始终托住头颈。',
      },
    ],
    ['拍嗝时避免用力拍打背部或遮挡口鼻。'],
  ),
  baby(
    'care_baby_latch_tips',
    'feeding_care',
    '衔乳与喂养姿势',
    '帮助减少乳头疼痛与吞气。',
    0,
    12,
    72,
    [
      {
        heading: '衔乳信号',
        body: '宝宝张大嘴含住大部分乳晕，下巴贴胸、鼻子可自由呼吸；吸吮有节奏、可听到吞咽声。',
      },
      {
        heading: '不适处理',
        body: '若持续疼痛或皲裂，可调整姿势并咨询哺乳顾问或医生，排除舌系带过短等问题。',
      },
    ],
    ['乳头出血、发热或乳房红肿硬块，请及时就医。'],
  ),
  baby(
    'care_baby_safe_sleep',
    'sleep_env',
    '安全睡眠环境',
    '降低睡眠相关风险的布置要点。',
    0,
    52,
    90,
    [
      {
        heading: '睡眠姿势',
        body: '单独仰睡于硬质床垫，床上无枕头、毛绒玩具、松散被褥；同房不同床更利于夜间照护。',
      },
      {
        heading: '温度与穿着',
        body: '室温舒适、避免过热；睡袋可代替毯子，确保口鼻不被遮挡。',
      },
    ],
    ['沙发上、水床、软床上睡眠不安全；吸烟环境会增加风险。'],
  ),
  baby(
    'care_baby_day_night',
    'sleep_env',
    '日夜节律培养',
    '帮助区分白天与夜晚的温和做法。',
    4,
    24,
    65,
    [
      {
        heading: '白天',
        body: '白天保持正常光线与适度互动，小睡不必刻意拉窗帘到全黑。',
      },
      {
        heading: '夜间',
        body: '夜间喂奶换尿布尽量低刺激：小夜灯、少说话，让宝宝感受「夜晚是休息时段」。',
      },
    ],
    ['4 月龄内夜醒频繁较常见，若担心发育或呼吸问题请咨询医生。'],
  ),
  baby(
    'care_baby_bath',
    'hygiene',
    '宝宝洗澡步骤',
    '频率、水温与注意事项。',
    0,
    52,
    68,
    [
      {
        heading: '频率',
        body: '新生儿不必每天洗澡，2–3 次/周或按需即可，脐带未脱落时注意保持干燥。',
      },
      {
        heading: '步骤',
        body: '室温温暖，先洗脸再洗身；托住头颈，从颈部向下清洗；洗后迅速擦干保暖。',
      },
    ],
    ['脐部红肿渗液、发热或皮疹扩散，请就医。'],
  ),
  baby(
    'care_baby_umbilical',
    'hygiene',
    '脐部护理',
    '脐带脱落前后的清洁与观察。',
    0,
    4,
    88,
    [
      {
        heading: '日常护理',
        body: '保持脐部干燥清洁，尿湿后及时更换尿布，避免摩擦脐带残端；一般无需酒精反复消毒，遵医嘱即可。',
      },
      {
        heading: '脱落过程',
        body: '通常 1–3 周内干燥脱落，少量分泌物或血痂可能可见。',
      },
    ],
    ['异味、脓性分泌物、周围皮肤红肿或发热，请就医。'],
  ),
  baby(
    'care_baby_nails',
    'hygiene',
    '剪指甲小技巧',
    '避免划伤的安全剪甲方法。',
    0,
    52,
    50,
    [
      {
        heading: '时机',
        body: '宝宝熟睡或喂奶后较配合；使用婴儿指甲剪，平直修剪，勿剪过短。',
      },
      {
        heading: '手足',
        body: '手指优先；脚趾甲一般较软，可更少修剪，防止嵌甲。',
      },
    ],
    ['若误伤出血，可轻压止血；持续红肿感染请就医。'],
  ),
  baby(
    'care_baby_diaper_rash',
    'diaper_skin',
    '尿布疹预防',
    '红屁屁的日常防护。',
    0,
    52,
    82,
    [
      {
        heading: '预防',
        body: '勤换尿布，清洁后完全晾干或轻拍干；可使用屏障膏（如氧化锌）隔离刺激。',
      },
      {
        heading: '选择',
        body: '大小便后温和清洗，避免含酒精湿巾频繁刺激；透气片刻再穿新尿布。',
      },
    ],
    ['皮疹渗液、出血或伴发热，请就医。'],
  ),
  baby(
    'care_baby_red_bottom',
    'diaper_skin',
    '红屁屁居家护理',
    '已发红时的处理步骤。',
    0,
    52,
    78,
    [
      {
        heading: '护理流程',
        body: '增加透气时间，每次换尿布清洁干燥后涂屏障膏；暂时避免紧裹尿布。',
      },
      {
        heading: '观察',
        body: '记录是否与新食物、抗生素或腹泻相关，便于医生判断。',
      },
    ],
    ['出现脓疱、溃烂或宝宝明显疼痛哭闹，请就医。'],
  ),
  baby(
    'care_baby_skin_moisture',
    'diaper_skin',
    '干燥与保湿',
    '秋冬季节皮肤护理。',
    0,
    52,
    55,
    [
      {
        heading: '洗澡后',
        body: '3 分钟内涂抹无香精婴儿润肤霜，重点干燥部位；不宜频繁使用成人护肤品。',
      },
      {
        heading: '环境',
        body: '适度加湿，避免过热导致皮肤水分流失。',
      },
    ],
    ['皮疹渗液、全身脱皮或伴发热，请就医。'],
  ),
  baby(
    'care_baby_fever_watch',
    'daily_obs',
    '发热居家观察',
    '体温测量与何时就医。',
    0,
    52,
    92,
    [
      {
        heading: '测量',
        body: '3 月龄内建议腋温或直肠温度（遵医嘱）；记录体温与时间、伴随症状。',
      },
      {
        heading: '护理',
        body: '适量补液、轻薄穿衣，不盲目捂汗；物理降温以舒适为度。',
      },
    ],
    [
      '3 月龄内发热、精神差、拒奶、呼吸急促、抽搐，请立即就医。',
      '高热持续或反复，请咨询医生。',
    ],
  ),
  baby(
    'care_baby_stuffy_nose',
    'daily_obs',
    '鼻塞护理',
    '缓解鼻塞的温和方法。',
    0,
    24,
    60,
    [
      {
        heading: '生理盐水',
        body: '可使用婴儿生理盐水滴鼻，软化分泌物后用吸鼻器轻柔吸出，避免损伤黏膜。',
      },
      {
        heading: '环境',
        body: '保持空气湿润，喂奶前清理鼻腔有助于吸吮。',
      },
    ],
    ['呼吸费力、口唇发紫、拒奶或发热，请立即就医。'],
  ),
  baby(
    'care_baby_when_er',
    'daily_obs',
    '哪些情况要尽快就医',
    '家长可对照的危险信号清单。',
    0,
    52,
    95,
    [
      {
        heading: '紧急信号',
        body: '呼吸困难、口唇发紫、抽搐、意识改变、严重脱水、便血、持续喷射性呕吐等需紧急就医。',
      },
      {
        heading: '尽快就诊',
        body: '3 月龄内发热、精神萎靡、拒奶超 8 小时、皮疹迅速扩散等，应尽快联系医生。',
      },
    ],
    ['不确定时，可拨打当地急救电话或前往急诊。'],
  ),
  baby(
    'care_baby_choking_milk',
    'feeding_care',
    '呛奶怎么办',
    '喂奶时呛咳的即时处理。',
    0,
    12,
    76,
    [
      {
        heading: '轻度呛咳',
        body: '暂停喂奶，竖抱拍背，待呼吸平稳后再继续；检查流速是否过快（瓶喂）。',
      },
      {
        heading: '预防',
        body: '选择合适流速奶嘴，避免平躺喂奶。',
      },
    ],
    ['持续咳嗽、发绀或呼吸异常，请立即就医。'],
  ),
  baby(
    'care_baby_hiccups',
    'feeding_care',
    '打嗝频繁',
    '婴儿打嗝的原因与处理。',
    0,
    24,
    45,
    [
      {
        heading: '原因',
        body: '膈肌未成熟、吃奶吞气较常见，多数无害，可自行缓解。',
      },
      {
        heading: '缓解',
        body: '竖抱轻拍、少量温水（已添加辅食且医生允许时）、等待自行停止。',
      },
    ],
    ['伴呕吐、拒奶或体重不增，请就医。'],
  ),
  baby(
    'care_baby_dry_skin',
    'diaper_skin',
    '干性湿疹倾向护理',
    '干燥、粗糙皮肤的保湿要点。',
    0,
    52,
    58,
    [
      {
        heading: '保湿',
        body: '每日润肤霜 1–2 次，洗澡水温不宜过高、时间不宜过长。',
      },
      {
        heading: '避免刺激',
        body: '选择无香精洗涤用品，纯棉衣物，避免过热出汗。',
      },
    ],
    ['渗液、结痂感染或范围迅速扩大，请就医。'],
  ),
  baby(
    'care_baby_cradle_cap',
    'hygiene',
    '头垢（乳痂）护理',
    '头皮鳞屑的温和处理。',
    0,
    12,
    48,
    [
      {
        heading: '护理',
        body: '洗澡前可用婴儿油软化，再用软毛刷轻柔清洁，勿强行抠剥。',
      },
    ],
    ['头皮红肿渗液或蔓延至面部，请就医。'],
  ),
  baby(
    'care_baby_sun_protection',
    'daily_obs',
    '日晒防护',
    '6 月龄内外出防晒要点。',
    0,
    52,
    40,
    [
      {
        heading: '原则',
        body: '6 月龄内尽量避免直射阳光，遮阳帽、遮阳伞、阴凉通风处活动。',
      },
      {
        heading: '防晒品',
        body: '婴儿防晒剂使用需参考说明书与医生建议，优先物理遮挡。',
      },
    ],
    ['晒伤、水疱或发热，请就医。'],
  ),
  maternal(
    'care_mat_morning_sickness',
    'body',
    '孕吐缓解思路',
    '早孕不适的饮食与休息建议。',
    5,
    14,
    90,
    [
      {
        heading: '饮食',
        body: '少量多餐，起床前可吃少量苏打饼干；避免空腹过久与油腻气味刺激。',
      },
      {
        heading: '休息',
        body: '保证睡眠，分散进食压力，严重时可记录呕吐次数供产检沟通。',
      },
    ],
    ['无法进食进水、体重下降、尿少或呕血，请尽快就医。'],
  ),
  maternal(
    'care_mat_back_pain',
    'body',
    '孕期腰酸背痛',
    '姿势与放松的居家方法。',
    12,
    40,
    75,
    [
      {
        heading: '姿势',
        body: '避免久站久坐，侧睡夹枕支撑；提重物时屈膝而非弯腰。',
      },
      {
        heading: '活动',
        body: '温和拉伸与散步有助于缓解，具体强度请遵医嘱。',
      },
    ],
    ['疼痛放射至腿部、麻木或规律宫缩样痛，请就医。'],
  ),
  maternal(
    'care_mat_swelling',
    'body',
    '孕期水肿观察',
    '生理性水肿与需警惕的区别。',
    20,
    40,
    70,
    [
      {
        heading: '常见情况',
        body: '傍晚脚踝轻度肿胀较常见，抬高下肢、适度活动可缓解。',
      },
      {
        heading: '记录',
        body: '每日同一时间观察肿胀程度，产检时告知医生。',
      },
    ],
    [
      '单腿突然肿胀疼痛、头痛视力模糊、血压升高等，请立即就医。',
      '具体用药与禁忌请咨询产检医生。',
    ],
  ),
  maternal(
    'care_mat_insomnia',
    'body',
    '孕期失眠',
    '改善睡眠的温和习惯。',
    8,
    40,
    65,
    [
      {
        heading: '睡眠卫生',
        body: '固定作息、睡前减少屏幕刺激；左侧卧并使用孕妇枕支撑。',
      },
      {
        heading: '放松',
        body: '轻度呼吸放松或温水泡脚，避免空腹或过饱入睡。',
      },
    ],
    ['持续焦虑影响生活、抑郁情绪，请寻求专业帮助。'],
  ),
  maternal(
    'care_mat_kick_count',
    'checkup',
    '胎动自数参考',
    '如何记录胎动并与医生沟通。',
    28,
    40,
    95,
    [
      {
        heading: '方法',
        body: '孕 28 周后可在安静时段计数，感受明显胎动次数；不同指南略有差异，以产检医生要求为准。',
      },
      {
        heading: '记录',
        body: '固定每天 1–2 个时段记录，发现明显减少时及时联系医院。',
      },
    ],
    ['胎动骤减或消失，请立即就医。'],
  ),
  maternal(
    'care_mat_checkup_prep',
    'checkup',
    '产检准备清单',
    '提高产检效率的小准备。',
    8,
    40,
    80,
    [
      {
        heading: '携带资料',
        body: '医保卡、既往检查报告、血压血糖记录、用药清单。',
      },
      {
        heading: '提问清单',
        body: '提前写下不适与疑问，便于与医生充分沟通。',
      },
    ],
    ['高危妊娠按医嘱增加产检频率。'],
  ),
  maternal(
    'care_mat_danger_signs',
    'checkup',
    '孕期危险信号',
    '需尽快就医的症状。',
    5,
    40,
    100,
    [
      {
        heading: '立即就医',
        body: '阴道大量出血、破水、规律宫缩（未足月）、严重头痛伴视力模糊、胎动明显减少、持续上腹痛等。',
      },
    ],
    ['不确定时，请致电产检医院或急诊咨询。'],
  ),
  maternal(
    'care_mat_caffeine',
    'nutrition',
    '咖啡因与茶饮',
    '孕期摄入量的科普参考。',
    5,
    40,
    60,
    [
      {
        heading: '参考',
        body: '多数指南建议孕期限制咖啡因总量，具体上限因个体差异而异，请遵医嘱。',
      },
      {
        heading: '替代',
        body: '可尝试无咖啡因饮品、稀释茶饮，注意含糖饮料热量。',
      },
    ],
    ['具体摄入上限请咨询产检医生。'],
  ),
  maternal(
    'care_mat_food_safety',
    'nutrition',
    '孕期饮食安全',
    '生食与卫生的注意事项。',
    5,
    40,
    72,
    [
      {
        heading: '风险食物',
        body: '未熟蛋肉、生鱼片、未消毒奶制品等微生物风险较高，建议充分加热。',
      },
      {
        heading: '卫生',
        body: '生熟分开、勤洗手，外出就餐选择可靠商家。',
      },
    ],
    ['合并糖尿病、高血压等，饮食需个体化指导。'],
  ),
  maternal(
    'care_mat_otc_meds',
    'medication',
    '孕期用药原则',
    '非处方药也需谨慎。',
    5,
    40,
    98,
    [
      {
        heading: '原则',
        body: '药品说明书中「孕妇慎用/禁用」需重视；感冒、止痛、抗过敏等用药前建议咨询医生或药师。',
      },
      {
        heading: '记录',
        body: '产检时携带正在使用的补充剂与药物清单。',
      },
    ],
    [
      '具体用药与禁忌请咨询产检医生或药师。',
      '勿自行服用他人推荐的中成药或偏方。',
    ],
  ),
  maternal(
    'care_mat_supplements',
    'medication',
    '叶酸与补充剂',
    '常见营养补充的科普说明。',
    5,
    40,
    85,
    [
      {
        heading: '叶酸',
        body: '备孕期至孕早期补充叶酸有助于神经管发育，剂量请按产检医生或指南建议。',
      },
      {
        heading: '其他',
        body: '铁、钙、DHA 等是否补充取决于饮食与化验结果，不宜盲目加量。',
      },
    ],
    ['补充剂选择和使用请咨询产检医生。'],
  ),
  maternal(
    'care_mat_anxiety',
    'mind',
    '孕期焦虑缓解',
    '情绪波动的自我照护。',
    5,
    40,
    78,
    [
      {
        heading: '自我照护',
        body: '规律作息、适度运动、与伴侣或信任的人倾诉；减少信息过载与负面比较。',
      },
      {
        heading: '求助',
        body: '持续失眠、恐慌或抑郁情绪影响生活时，可寻求心理咨询或产科心理支持。',
      },
    ],
    ['有自伤或伤害他人想法，请立即寻求专业帮助。'],
  ),
  maternal(
    'care_mat_partner_support',
    'mind',
    '家人如何支持孕妈',
    '分担与陪伴的具体建议。',
    5,
    40,
    55,
    [
      {
        heading: '分担',
        body: '承担家务、陪产检、学习分娩与哺乳知识，减少孕妈独自决策压力。',
      },
      {
        heading: '沟通',
        body: '倾听而不急于给方案，尊重孕妈对身体感受的描述。',
      },
    ],
    ['出现家庭暴力或严重冲突，请寻求外界支持。'],
  ),
  maternal(
    'care_mat_birth_bag',
    'birth_prep',
    '待产包准备提醒',
    '入院物品的分阶段整理。',
    32,
    40,
    70,
    [
      {
        heading: '证件与资料',
        body: '身份证、医保、产检本、手机充电器等。',
      },
      {
        heading: '妈妈与宝宝用品',
        body: '可按医院清单准备产褥垫、哺乳用品、新生儿衣物等，详见小程序待产包功能。',
      },
    ],
    ['早产风险者请提前与医生确认入院准备。'],
  ),
  maternal(
    'care_mat_labor_signals',
    'birth_prep',
    '临产信号识别',
    '何时联系医院。',
    36,
    40,
    88,
    [
      {
        heading: '可能信号',
        body: '规律宫缩逐渐加强、见红、破水（羊水流出）等，不同人表现不一。',
      },
      {
        heading: '行动',
        body: '按产检医院告知的时机出发；破水后注意体位与卫生，尽快联系医院。',
      },
    ],
    ['出血量大、胎动减少、剧烈腹痛，请立即就医。'],
  ),
  maternal(
    'care_mat_oral_health',
    'body',
    '孕期口腔护理',
    '牙龈肿胀与看牙时机。',
    5,
    40,
    50,
    [
      {
        heading: '日常',
        body: '轻柔刷牙、使用牙线；激素变化可能加重牙龈出血，定期口腔检查。',
      },
      {
        heading: '看牙',
        body: '必要时治疗需告知医生怀孕情况，部分操作可安排在孕中期相对安全时段（遵医嘱）。',
      },
    ],
    ['面部明显肿胀伴发热，请就医。'],
  ),
];

const enriched = topics.map((t) => ({
  ...t,
  disclaimer: DISCLAIMER,
  reviewStatus: 'approved',
  status: 'published',
}));

const babyCount = enriched.filter((t) => t.audience === 'baby').length;
const maternalCount = enriched.filter((t) => t.audience === 'maternal').length;
if (babyCount < 20 || maternalCount < 15) {
  throw new Error(`数量不足: baby=${babyCount}, maternal=${maternalCount}`);
}

const out = {
  contentVersion: 'care-phase1',
  categories: {
    baby: {
      soothing: '安抚哭闹',
      feeding_care: '喂养相关',
      sleep_env: '睡眠与安全',
      hygiene: '清洁护理',
      diaper_skin: '屁屁与皮肤',
      daily_obs: '日常观察',
    },
    maternal: {
      body: '身体变化',
      checkup: '产检与监测',
      nutrition: '营养与禁忌',
      medication: '用药与禁忌',
      mind: '情绪与休息',
      birth_prep: '待产准备',
    },
  },
  topics: enriched,
};

const target = join(
  __dirname,
  '../content/care/care-topics.phase1.json',
);
writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
console.log(`Wrote ${target}: baby=${babyCount}, maternal=${maternalCount}`);
