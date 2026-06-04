/**
 * 早教游戏库 P0 种子数据。
 *
 * D-06 已确认 P0 必须含 games seed，保证本周计划和游戏库可直接联调。
 */
import { GameModule } from '../enums/game-module.enum';
import { GameStatus } from '../enums/game-status.enum';

export interface GameSeedRow {
  code: string;
  module: GameModule;
  title: string;
  description: string;
  purpose: string;
  minAgeMonth: number;
  maxAgeMonth: number;
  minAgeWeek: number;
  maxAgeWeek: number;
  durationMin: number;
  materials?: string;
  steps?: Array<{ title: string; desc: string }>;
  tips?: string;
  safetyTips?: string[];
  source?: string;
  coverImage?: string;
  abilityTags?: string[];
}

export const GAME_SEED_STATUS = GameStatus.PUBLISHED;

export const GAME_SEED_ROWS: GameSeedRow[] = [
  {
    code: 'p0-gross-tummy-tracking',
    module: GameModule.GROSS_MOTOR,
    title: '趴卧追视',
    description: '让宝宝趴卧，用玩具引导视线左右移动。',
    purpose: '锻炼颈部力量与视觉追踪。',
    minAgeMonth: 0,
    maxAgeMonth: 6,
    minAgeWeek: 4,
    maxAgeWeek: 24,
    durationMin: 10,
    materials: '颜色鲜艳的摇铃或卡片',
    steps: [
      { title: '准备', desc: '在平坦软垫上让宝宝趴卧，家长跪坐一侧。' },
      { title: '引导', desc: '缓慢移动玩具，鼓励宝宝追视。' },
      { title: '结束', desc: '每次 3–5 分钟，宝宝烦躁即停止。' },
    ],
    tips: '避免刚喂奶后立即趴卧。',
    safetyTips: ['全程看护，防止口鼻遮挡'],
    source: 'AAP 运动发展参考',
    abilityTags: ['大运动'],
  },
  {
    code: 'p0-fine-rattle-grasp',
    module: GameModule.FINE_MOTOR,
    title: '抓握小铃铛',
    description: '提供轻质摇铃，鼓励宝宝抓握摇晃。',
    purpose: '促进手部抓握与听觉反馈。',
    minAgeMonth: 2,
    maxAgeMonth: 9,
    minAgeWeek: 8,
    maxAgeWeek: 36,
    durationMin: 8,
    materials: '轻质小铃铛',
    steps: [
      { title: '递送', desc: '将铃铛放在宝宝手心附近。' },
      { title: '鼓励', desc: '轻触手背，帮助闭合手指。' },
    ],
    abilityTags: ['精细运动'],
  },
  {
    code: 'p0-cognitive-contrast-card-tracking',
    module: GameModule.COGNITIVE,
    title: '黑白卡追视',
    description: '使用高对比度卡片，缓慢移动刺激视觉。',
    purpose: '刺激视觉皮层发育。',
    minAgeMonth: 0,
    maxAgeMonth: 4,
    minAgeWeek: 0,
    maxAgeWeek: 16,
    durationMin: 5,
    materials: '黑白对比卡片',
    abilityTags: ['感官认知'],
  },
  {
    code: 'p0-language-sound-imitation',
    module: GameModule.LANGUAGE,
    title: '声音模仿',
    description: '对着宝宝缓慢发出元音，等待宝宝回应。',
    purpose: '练习听觉注意和亲子回应。',
    minAgeMonth: 1,
    maxAgeMonth: 12,
    minAgeWeek: 4,
    maxAgeWeek: 52,
    durationMin: 10,
    abilityTags: ['语言启蒙'],
  },
  {
    code: 'p0-social-peekaboo',
    module: GameModule.SOCIAL_EMOTIONAL,
    title: '躲猫猫',
    description: '用手帕遮脸再打开，配合夸张表情。',
    purpose: '建立客体恒存与社交微笑。',
    minAgeMonth: 3,
    maxAgeMonth: 12,
    minAgeWeek: 12,
    maxAgeWeek: 52,
    durationMin: 8,
    abilityTags: ['社交'],
  },
  {
    code: 'p0-gross-side-roll-prep',
    module: GameModule.GROSS_MOTOR,
    title: '侧卧翻身预备',
    description: '辅助宝宝侧卧，轻推臀部完成翻身体验。',
    purpose: '增强躯干力量，为翻身做准备。',
    minAgeMonth: 3,
    maxAgeMonth: 8,
    minAgeWeek: 12,
    maxAgeWeek: 32,
    durationMin: 10,
    abilityTags: ['大运动'],
  },
  {
    code: 'p0-fine-pincer-soft-food',
    module: GameModule.FINE_MOTOR,
    title: '指捏辅食块',
    description: '提供合适大小的软食块，鼓励捏取。',
    purpose: '锻炼拇食指对捏。',
    minAgeMonth: 6,
    maxAgeMonth: 12,
    minAgeWeek: 24,
    maxAgeWeek: 52,
    durationMin: 12,
    abilityTags: ['精细运动'],
  },
  {
    code: 'p0-cognitive-mirror-me',
    module: GameModule.COGNITIVE,
    title: '镜子里的我',
    description: '抱着宝宝看安全镜，指认五官。',
    purpose: '促进自我认知与视觉观察。',
    minAgeMonth: 4,
    maxAgeMonth: 12,
    minAgeWeek: 16,
    maxAgeWeek: 52,
    durationMin: 8,
    abilityTags: ['感官认知'],
  },
  {
    code: 'p0-language-rhyme-rhythm',
    module: GameModule.LANGUAGE,
    title: '儿歌节奏拍',
    description: '边唱儿歌边轻拍宝宝手心或脚丫。',
    purpose: '节奏感与语言韵律输入。',
    minAgeMonth: 2,
    maxAgeMonth: 12,
    minAgeWeek: 8,
    maxAgeWeek: 52,
    durationMin: 10,
    abilityTags: ['语言启蒙'],
  },
  {
    code: 'p0-social-expression-guess',
    module: GameModule.SOCIAL_EMOTIONAL,
    title: '表情猜猜猜',
    description: '做出开心、惊讶表情，让宝宝模仿观察。',
    purpose: '情绪识别与社交互动。',
    minAgeMonth: 4,
    maxAgeMonth: 12,
    minAgeWeek: 16,
    maxAgeWeek: 52,
    durationMin: 8,
    abilityTags: ['社交'],
  },
];
