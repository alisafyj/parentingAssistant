/**
 * Phase 1 游戏内容包构建器：0-12 月，5 模块 × 10 条 = 50 条。
 */
import { ContentReviewStatus } from '../../common/enums/content-review-status.enum';
import { GameModule } from '../../modules/education/enums/game-module.enum';
import {
  gameCoverPublicUrl,
  resolveGameAbilityFolderKey,
} from '../game-media.util';
import type { GameContentPackFile, GameContentPackItem } from '../types/content-pack.types';

const VERSION = 'game-phase1';
const SOURCE = 'AAP / CDC / NHS 公开资料改写';

interface GameDraft {
  slug: string;
  title: string;
  description: string;
  purpose: string;
  minAgeWeek: number;
  maxAgeWeek: number;
  minAgeMonth: number;
  maxAgeMonth: number;
  durationMin: number;
  materials?: string;
  tips?: string;
  tags: string[];
}

const MODULE_PREFIX: Record<GameModule, string> = {
  [GameModule.GROSS_MOTOR]: 'gross',
  [GameModule.FINE_MOTOR]: 'fine',
  [GameModule.LANGUAGE]: 'lang',
  [GameModule.COGNITIVE]: 'cog',
  [GameModule.SOCIAL_EMOTIONAL]: 'social',
};

function buildGame(
  module: GameModule,
  draft: GameDraft,
  sortOrder: number,
): GameContentPackItem {
  const code = `${MODULE_PREFIX[module]}_${draft.slug}_w${String(draft.minAgeWeek).padStart(3, '0')}_w${String(draft.maxAgeWeek).padStart(3, '0')}`;
  return {
    code,
    module,
    title: draft.title,
    description: draft.description,
    purpose: draft.purpose,
    minAgeWeek: draft.minAgeWeek,
    maxAgeWeek: draft.maxAgeWeek,
    minAgeMonth: draft.minAgeMonth,
    maxAgeMonth: draft.maxAgeMonth,
    durationMin: draft.durationMin,
    materials: draft.materials,
    steps: [
      { title: '准备', desc: '选择宝宝清醒、状态稳定的时间，准备好软垫与道具。' },
      { title: '互动', desc: draft.description },
      { title: '结束', desc: '宝宝出现烦躁、困倦或不适时立即停止。' },
    ],
    tips: draft.tips ?? '以下为育儿科普参考，不能替代医生诊断。',
    safetyTips: ['全程看护', '避免强迫', '不适即停'],
    abilityTags: draft.tags,
    coverImage: gameCoverPublicUrl(
      code,
      resolveGameAbilityFolderKey({ module, abilityTags: draft.tags }),
    ),
    sourceName: SOURCE,
    reviewStatus: ContentReviewStatus.APPROVED,
    contentVersion: VERSION,
    sortOrder,
  };
}

const GROSS: GameDraft[] = [
  { slug: 'tummy_tracking', title: '趴卧追视', description: '让宝宝短时间趴卧，用高对比玩具缓慢引导视线移动。', purpose: '帮助练习抬头与视觉追踪。', minAgeWeek: 4, maxAgeWeek: 24, minAgeMonth: 1, maxAgeMonth: 6, durationMin: 5, materials: '软垫、摇铃', tags: ['大运动'] },
  { slug: 'side_roll_prep', title: '侧卧翻身预备', description: '辅助宝宝侧卧，轻推完成翻身体验。', purpose: '增强躯干力量，为翻身做准备。', minAgeWeek: 12, maxAgeWeek: 32, minAgeMonth: 3, maxAgeMonth: 8, durationMin: 8, tags: ['大运动'] },
  { slug: 'supported_sit', title: '扶坐稳头', description: '家长从背后环抱，让宝宝在支撑下短暂坐起。', purpose: '练习头颈与躯干控制。', minAgeWeek: 16, maxAgeWeek: 36, minAgeMonth: 4, maxAgeMonth: 9, durationMin: 5, tags: ['大运动'] },
  { slug: 'reaching_play', title: '伸手够物', description: '把玩具放在宝宝前方略远处，鼓励伸手够取。', purpose: '促进上肢伸展与手眼协调。', minAgeWeek: 20, maxAgeWeek: 40, minAgeMonth: 5, maxAgeMonth: 10, durationMin: 8, tags: ['大运动'] },
  { slug: 'crawl_tunnel', title: '爬行通道', description: '用枕头搭出低矮通道，引导宝宝爬过。', purpose: '鼓励爬行与空间探索。', minAgeWeek: 28, maxAgeWeek: 48, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, tags: ['大运动'] },
  { slug: 'pull_stand', title: '扶站体验', description: '在稳固家具旁让宝宝扶站片刻。', purpose: '感受站立与下肢承重。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 5, tips: '确保家具稳固且周围有软垫。', tags: ['大运动'] },
  { slug: 'ball_roll', title: '滚球追逐', description: '缓慢滚软球，鼓励宝宝爬或伸手追。', purpose: '结合大运动与追视。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 10, materials: '软球', tags: ['大运动'] },
  { slug: 'leg_bicycle', title: '蹬腿游戏', description: '宝宝仰躺，轻轻交替屈伸双腿。', purpose: '放松与下肢活动。', minAgeWeek: 8, maxAgeWeek: 28, minAgeMonth: 2, maxAgeMonth: 7, durationMin: 5, tags: ['大运动'] },
  { slug: 'tummy_reach', title: '趴卧伸手', description: '趴卧时将玩具放在稍前方，鼓励伸手。', purpose: '强化趴卧时的上肢力量。', minAgeWeek: 16, maxAgeWeek: 36, minAgeMonth: 4, maxAgeMonth: 9, durationMin: 6, tags: ['大运动'] },
  { slug: 'cruise_walk', title: '扶走探索', description: '沿沙发边沿扶走几步。', purpose: '为独立行走做准备。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 8, tags: ['大运动'] },
];

const FINE: GameDraft[] = [
  { slug: 'rattle_grasp', title: '抓握小铃铛', description: '提供轻质摇铃，鼓励抓握摇晃。', purpose: '促进手部抓握与听觉反馈。', minAgeWeek: 8, maxAgeWeek: 36, minAgeMonth: 2, maxAgeMonth: 9, durationMin: 8, materials: '轻质摇铃', tags: ['精细运动'] },
  { slug: 'finger_food_pinch', title: '指捏软食块', description: '提供合适大小的软食块，鼓励捏取。', purpose: '锻炼拇食指对捏。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 12, tags: ['精细运动'] },
  { slug: 'cloth_pull', title: '抽纸巾游戏', description: '在监督下让宝宝抽软纸巾。', purpose: '练习抓拉动作。', minAgeWeek: 20, maxAgeWeek: 44, minAgeMonth: 5, maxAgeMonth: 11, durationMin: 6, tags: ['精细运动'] },
  { slug: 'stack_cups', title: '叠杯游戏', description: '示范把软杯叠起再推倒。', purpose: '手眼协调与因果理解。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, materials: '软质叠杯', tags: ['精细运动'] },
  { slug: 'transfer_bowl', title: '容器转移', description: '把小块物品从一碗转移到另一碗。', purpose: '练习松手与精准投放。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
  { slug: 'stick_post', title: '插棒入孔', description: '用粗棒插入大孔容器。', purpose: '对位与精细控制。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tags: ['精细运动'] },
  { slug: 'page_turn', title: '翻硬板书', description: '一起翻厚纸板书页。', purpose: '手指灵活与阅读兴趣。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, materials: '硬板书', tags: ['精细运动'] },
  { slug: 'shake_bottle', title: '摇响瓶', description: '在密封瓶内放少量颗粒，一起摇晃。', purpose: '握持与摇晃动作。', minAgeWeek: 16, maxAgeWeek: 40, minAgeMonth: 4, maxAgeMonth: 10, durationMin: 6, tags: ['精细运动'] },
  { slug: 'peel_sticker', title: '撕贴游戏', description: '在大贴纸边缘辅助撕下再粘贴。', purpose: '拇食指配合。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 8, tags: ['精细运动'] },
  { slug: 'spoon_scoop', title: '勺子舀取', description: '用软勺舀大颗粒食物。', purpose: '自助进食前的手部练习。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
];

const LANG: GameDraft[] = [
  { slug: 'vowel_echo', title: '元音回应', description: '缓慢发出「啊、哦」，等待宝宝回应。', purpose: '建立轮流发声。', minAgeWeek: 4, maxAgeWeek: 52, minAgeMonth: 1, maxAgeMonth: 12, durationMin: 5, tags: ['语言启蒙'] },
  { slug: 'nursery_clap', title: '儿歌节奏拍', description: '边唱儿歌边轻拍手心或脚丫。', purpose: '节奏感与语言韵律。', minAgeWeek: 8, maxAgeWeek: 52, minAgeMonth: 2, maxAgeMonth: 12, durationMin: 10, tags: ['语言启蒙'] },
  { slug: 'name_call', title: '叫名回应', description: '在侧方轻声叫宝宝名字，观察转头。', purpose: '名字识别与听觉注意。', minAgeWeek: 12, maxAgeWeek: 52, minAgeMonth: 3, maxAgeMonth: 12, durationMin: 5, tags: ['语言启蒙'] },
  { slug: 'picture_name', title: '指图命名', description: '指认绘本中的常见物品并缓慢命名。', purpose: '词汇输入。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 8, materials: '硬板书', tags: ['语言启蒙'] },
  { slug: 'babble_copy', title: '模仿咿呀', description: '重复宝宝发出的音节，夸张口型。', purpose: '鼓励发声尝试。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 6, tags: ['语言启蒙'] },
  { slug: 'body_parts', title: '认识五官', description: '指认眼、鼻、口并缓慢命名。', purpose: '身体词汇。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'sound_box', title: '听音找物', description: '摇晃不同发声玩具，让宝宝寻找声源。', purpose: '听觉定位。', minAgeWeek: 12, maxAgeWeek: 40, minAgeMonth: 3, maxAgeMonth: 10, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'pause_song', title: '停唱等待', description: '唱熟悉儿歌时在结尾停顿，等待宝宝发声。', purpose: '轮流与预期。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'daily_narrate', title: '生活解说', description: '换尿布、穿衣时缓慢解说正在做的事。', purpose: '情境语言输入。', minAgeWeek: 0, maxAgeWeek: 52, minAgeMonth: 0, maxAgeMonth: 12, durationMin: 5, tags: ['语言启蒙'] },
  { slug: 'gesture_wave', title: '挥手再见', description: '分别时示范挥手并说「再见」。', purpose: '手势与社交语言。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 5, tags: ['语言启蒙'] },
];

const COG: GameDraft[] = [
  { slug: 'high_contrast', title: '黑白卡追视', description: '用高对比卡片缓慢移动刺激视觉。', purpose: '视觉刺激与追视。', minAgeWeek: 0, maxAgeWeek: 16, minAgeMonth: 0, maxAgeMonth: 4, durationMin: 5, materials: '黑白卡', tags: ['感官认知'] },
  { slug: 'mirror_face', title: '镜子里的我', description: '抱着宝宝看安全镜，指认五官。', purpose: '自我认知。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 8, materials: '安全镜', tags: ['感官认知'] },
  { slug: 'texture_touch', title: '材质触摸', description: '让宝宝触摸不同材质布片。', purpose: '触觉探索。', minAgeWeek: 12, maxAgeWeek: 40, minAgeMonth: 3, maxAgeMonth: 10, durationMin: 8, tags: ['感官认知'] },
  { slug: 'hide_toy', title: '部分藏物', description: '用布部分盖住玩具，鼓励寻找。', purpose: '客体恒存初步体验。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'shape_fit', title: '形状入盒', description: '把大块形状放入对应开口。', purpose: '形状匹配。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, materials: '形状盒', tags: ['感官认知'] },
  { slug: 'color_sort', title: '颜色分组', description: '把同色积木放一起。', purpose: '颜色分类启蒙。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 10, tags: ['感官认知'] },
  { slug: 'sound_match', title: '听声找玩具', description: '摇晃不同玩具，让宝宝指认相同声音。', purpose: '听觉记忆。', minAgeWeek: 20, maxAgeWeek: 44, minAgeMonth: 5, maxAgeMonth: 11, durationMin: 8, tags: ['感官认知'] },
  { slug: 'water_play', title: '安全玩水', description: '在浅盆内玩水、舀水。', purpose: '感官与因果。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, tips: '全程看护，水量浅、温度适宜。', tags: ['感官认知'] },
  { slug: 'light_shadow', title: '手影游戏', description: '用手电筒在墙上做简单手影。', purpose: '视觉与注意力。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'object_permanence', title: '完全藏猫猫', description: '完全盖住玩具再揭开。', purpose: '客体恒存。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
];

const SOCIAL: GameDraft[] = [
  { slug: 'peekaboo', title: '躲猫猫', description: '用手帕遮脸再打开，配合表情。', purpose: '社交微笑与预期。', minAgeWeek: 12, maxAgeWeek: 52, minAgeMonth: 3, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'face_guess', title: '表情猜猜猜', description: '做出开心、惊讶表情，让宝宝观察。', purpose: '情绪识别。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'copy_me', title: '模仿我', description: '做拍手、敲桌等简单动作，等待模仿。', purpose: '模仿与互动。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'turn_take', title: '轮流游戏', description: '滚球来回传递。', purpose: '轮流与社交规则。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, tags: ['社交'] },
  { slug: 'comfort_hug', title: '拥抱安抚', description: '在清醒时进行温柔拥抱与轻拍。', purpose: '安全感建立。', minAgeWeek: 0, maxAgeWeek: 52, minAgeMonth: 0, maxAgeMonth: 12, durationMin: 5, tags: ['社交'] },
  { slug: 'hello_stranger', title: '熟悉人介绍', description: '向宝宝介绍来访的熟悉照顾者。', purpose: '陌生人焦虑过渡。', minAgeWeek: 20, maxAgeWeek: 44, minAgeMonth: 5, maxAgeMonth: 11, durationMin: 5, tags: ['社交'] },
  { slug: 'dance_hold', title: '抱舞摇摆', description: '抱着宝宝随慢音乐轻轻摇摆。', purpose: '亲子联结。', minAgeWeek: 8, maxAgeWeek: 52, minAgeMonth: 2, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'bye_routine', title: '告别仪式', description: '固定告别流程：挥手、说再见、拥抱。', purpose: '分离预期。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 5, tags: ['社交'] },
  { slug: 'shared_laugh', title: '逗笑互动', description: '用夸张表情和声音逗笑，观察回应。', purpose: '积极情绪共享。', minAgeWeek: 12, maxAgeWeek: 52, minAgeMonth: 3, maxAgeMonth: 12, durationMin: 6, tags: ['社交'] },
  { slug: 'help_hand', title: '协助参与', description: '让宝宝参与简单家务，如递布。', purpose: '参与感与协作。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
];

function buildModulePack(
  module: GameModule,
  drafts: GameDraft[],
  baseOrder: number,
): GameContentPackItem[] {
  return drafts.map((draft, index) =>
    buildGame(module, draft, baseOrder + index * 10),
  );
}

export const GAME_PHASE1_ITEMS: GameContentPackItem[] = [
  ...buildModulePack(GameModule.GROSS_MOTOR, GROSS, 10),
  ...buildModulePack(GameModule.FINE_MOTOR, FINE, 110),
  ...buildModulePack(GameModule.LANGUAGE, LANG, 210),
  ...buildModulePack(GameModule.COGNITIVE, COG, 310),
  ...buildModulePack(GameModule.SOCIAL_EMOTIONAL, SOCIAL, 410),
];

export const GAME_PHASE1_PACK: GameContentPackFile = {
  version: '1',
  contentVersion: VERSION,
  items: GAME_PHASE1_ITEMS,
};
