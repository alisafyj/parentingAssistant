export interface StaticMilestoneContent {
  title: string;
  content: string;
  encouragement: string;
}

/** FAQ 按钮跳转目标（与前端 home-navigation 对齐） */
export type StaticFaqActionTarget =
  | { kind: 'education_game'; gameCode: string }
  | { kind: 'care_topic'; careTopicCode: string; sectionAnchor?: string }
  | { kind: 'growth_feeding' }
  | { kind: 'growth_sleep' };

export interface StaticFaqAction {
  text: string;
  type: 'exercise' | 'ai';
  target?: StaticFaqActionTarget;
}

export interface StaticFaqContent {
  title: string;
  content: string;
  actions: StaticFaqAction[];
}

export interface StaticGameContent {
  title: string;
  description: string;
}

const MILESTONES: StaticMilestoneContent[] = [
  {
    title: '本周最值得期待的事',
    content:
      '你可能会第一次看到宝宝的社交性微笑，它不是睡梦中的抽动，而是真正在对你笑。',
    encouragement: '你又陪宝宝解锁了一个新本领，这种时刻值得纪念。',
  },
  {
    title: '本周最值得期待的事',
    content: '宝宝可能开始更稳定地抬头，短短几秒也是颈背力量慢慢变强的信号。',
    encouragement: '你耐心陪伴的每一次趴卧练习，都在帮宝宝靠近新的小本领。',
  },
  {
    title: '本周最值得期待的事',
    content:
      '宝宝也许会更频繁地追着声音和人脸转头，说明他正在认真认识这个世界。',
    encouragement: '你温柔的声音和回应，正在成为宝宝探索世界时最安心的坐标。',
  },
];

const FAQS: StaticFaqContent[] = [
  {
    title: '和你一样，很多爸妈正在研究……',
    content: '胀气与黄昏哭闹：宝宝一到傍晚就哭闹不止、满脸通红、肚子鼓鼓的。',
    actions: [
      {
        text: '试试排气操',
        type: 'exercise',
        target: {
          kind: 'care_topic',
          careTopicCode: 'care_baby_gas_relief',
          sectionAnchor: '排气操',
        },
      },
      { text: '了解更多安抚方法', type: 'ai' },
    ],
  },
  {
    title: '和你一样，很多爸妈正在研究……',
    content:
      '睡眠倒退：宝宝突然更难哄睡、夜醒变多，常和发育跃迁与作息变化有关。',
    actions: [
      { text: '看看安睡技巧', type: 'exercise' },
      { text: '问问 AI 助手', type: 'ai' },
    ],
  },
  {
    title: '和你一样，很多爸妈正在研究……',
    content:
      '吃奶节奏变化：宝宝有时吃得少、有时又频繁要奶，可能与猛长期和安抚需求有关。',
    actions: [
      { text: '记录喂养', type: 'exercise', target: { kind: 'growth_feeding' } },
      { text: '了解喂养信号', type: 'ai' },
    ],
  },
];

const GAMES: StaticGameContent[] = [
  {
    title: '趴卧追视',
    description: '游戏：趴卧追视；目的：锻炼颈部力量与视觉追踪。',
  },
  {
    title: '声音模仿',
    description: '游戏：声音模仿；目的：练习听觉注意和亲子回应。',
  },
  {
    title: '小手抓握',
    description: '游戏：小手抓握；目的：帮助宝宝感受触觉和手部控制。',
  },
];

/** 出生后首页心语（偏育儿陪伴与安抚） */
const QUOTES = [
  '「黄昏哭闹」不是你的错，也不是奶的问题。你做得很好，再坚持一下。',
  '宝宝慢慢长大，你也在慢慢成为更懂他的爸爸妈妈。',
  '今天不必做到完美，稳定的拥抱和回应已经很珍贵。',
  '那些看似重复的喂奶、安抚和陪玩，都是宝宝安全感的来源。',
];

/** 预产期模式心语（偏孕期自我关怀与期待） */
const DUE_QUOTES = [
  '你正在认真准备与宝宝见面，这份用心本身就很了不起。',
  '孕期有起伏很正常，请也给自己留一点休息和温柔。',
  '不必一次做对所有事，边走边学、边问边准备就很好。',
  '今天若有点累，允许自己慢下来，身体和情绪都值得被照顾。',
  '每一次产检与整理待产包，都是在为宝宝搭一座安心的桥。',
  '成为妈妈没有标准答案，你的陪伴方式就是最好的开始。',
  '若感到焦虑，可以和信任的人聊聊，也可以随时向医生求证。',
  '距离见面又近了一点，请相信自己和宝宝都在努力。',
];

export function pickStaticMilestone(
  weekNumber: number,
): StaticMilestoneContent {
  return MILESTONES[weekNumber % MILESTONES.length];
}

export function pickStaticFaq(weekNumber: number): StaticFaqContent {
  return FAQS[weekNumber % FAQS.length];
}

export function pickStaticGame(weekNumber: number): StaticGameContent {
  return GAMES[weekNumber % GAMES.length];
}

export function pickQuote(seed: number): string {
  return QUOTES[Math.abs(seed) % QUOTES.length];
}

export function pickDueQuote(seed: number): string {
  return DUE_QUOTES[Math.abs(seed) % DUE_QUOTES.length];
}

export function allQuotes(): string[] {
  return QUOTES;
}

export function allDueQuotes(): string[] {
  return DUE_QUOTES;
}
