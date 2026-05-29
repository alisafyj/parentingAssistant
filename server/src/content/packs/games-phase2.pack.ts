/**
 * Phase 2 新增游戏：0-12 月，5 模块 × 20 条 = 100 条（与 Phase 1 合并后共 150 条）。
 */
import { GameModule } from '../../modules/education/enums/game-module.enum';
import type { GameContentPackItem } from '../types/content-pack.types';
import { buildModuleGames, type GameDraft } from './games-pack-build.util';

const VERSION = 'game-phase2';
const SOURCE = 'AAP / CDC / NHS 公开资料改写';

const GROSS: GameDraft[] = [
  { slug: 'head_lift_prone', title: '趴卧抬头望', description: '趴卧时用有声玩具在视线前方缓慢移动，鼓励抬头。', purpose: '强化颈背肌群与视觉追踪。', minAgeWeek: 2, maxAgeWeek: 20, minAgeMonth: 0, maxAgeMonth: 5, durationMin: 5, materials: '软垫、摇铃', tags: ['大运动'] },
  { slug: 'elbow_tummy', title: '肘撑趴卧', description: '引导宝宝用前臂支撑趴卧，短暂保持。', purpose: '为抬头与翻身打基础。', minAgeWeek: 8, maxAgeWeek: 28, minAgeMonth: 2, maxAgeMonth: 7, durationMin: 6, tags: ['大运动'] },
  { slug: 'wedge_tummy', title: '垫高趴卧', description: '在胸下垫小毛巾卷，减轻抬头难度。', purpose: '渐进式趴卧练习。', minAgeWeek: 4, maxAgeWeek: 24, minAgeMonth: 1, maxAgeMonth: 6, durationMin: 5, tags: ['大运动'] },
  { slug: 'mirror_tummy', title: '趴卧照镜子', description: '趴卧时放置安全镜，让宝宝观察自己。', purpose: '延长趴卧兴趣与抬头动机。', minAgeWeek: 8, maxAgeWeek: 32, minAgeMonth: 2, maxAgeMonth: 8, durationMin: 6, materials: '安全镜', tags: ['大运动'] },
  { slug: 'pivot_reach', title: '原地转够物', description: '把玩具放在身体侧方，鼓励躯干转向够取。', purpose: '练习躯干旋转与重心转移。', minAgeWeek: 16, maxAgeWeek: 36, minAgeMonth: 4, maxAgeMonth: 9, durationMin: 8, tags: ['大运动'] },
  { slug: 'sideways_roll', title: '侧向翻身练', description: '从仰卧轻推至侧卧，再辅助完成翻身。', purpose: '建立双侧翻身经验。', minAgeWeek: 14, maxAgeWeek: 34, minAgeMonth: 3, maxAgeMonth: 8, durationMin: 8, tags: ['大运动'] },
  { slug: 'supported_kneel', title: '扶膝摇摆', description: '扶住宝宝腋下，短暂体验跪姿前后轻摇。', purpose: '感受跪姿与躯干稳定。', minAgeWeek: 24, maxAgeWeek: 44, minAgeMonth: 6, maxAgeMonth: 11, durationMin: 6, tags: ['大运动'] },
  { slug: 'bounce_stand', title: '扶站轻弹跳', description: '扶腋下让宝宝脚触地，随节奏轻微弹跳。', purpose: '刺激下肢承重与平衡反应。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 6, tags: ['大运动'] },
  { slug: 'pillow_crawl', title: '枕头坡爬行', description: '用枕头搭缓坡，鼓励从下往上爬。', purpose: '增强爬行动机与上肢推力。', minAgeWeek: 26, maxAgeWeek: 48, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 10, tags: ['大运动'] },
  { slug: 'tunnel_crawl', title: '布隧道爬行', description: '用布搭低矮通道，家长在前方鼓励爬过。', purpose: '空间探索与连续爬行。', minAgeWeek: 30, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, tags: ['大运动'] },
  { slug: 'obstacle_soft', title: '软垫障碍爬', description: '在爬行路径放软垫、抱枕，引导绕行或爬过。', purpose: '提升爬行规划能力。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 12, tags: ['大运动'] },
  { slug: 'bean_bag_sit', title: '豆袋靠坐', description: '让宝宝靠坐豆袋或沙发角，前方摆放玩具。', purpose: '在保护下练习独坐平衡。', minAgeWeek: 20, maxAgeWeek: 40, minAgeMonth: 5, maxAgeMonth: 10, durationMin: 8, tags: ['大运动'] },
  { slug: 'sit_reach_side', title: '坐位侧够', description: '坐位时将玩具放左右两侧，鼓励侧身够取。', purpose: '坐位平衡与侧向伸展。', minAgeWeek: 24, maxAgeWeek: 44, minAgeMonth: 6, maxAgeMonth: 11, durationMin: 8, tags: ['大运动'] },
  { slug: 'boat_sway', title: '摇摆小船', description: '家长坐姿，让宝宝趴在大腿前臂上轻轻前后摇。', purpose: '前庭刺激与躯干控制。', minAgeWeek: 12, maxAgeWeek: 36, minAgeMonth: 3, maxAgeMonth: 9, durationMin: 6, tags: ['大运动'] },
  { slug: 'hammock_cradle', title: '怀抱微摇', description: '竖抱或摇篮式怀抱，随慢音乐轻微摇摆。', purpose: '安抚与前庭输入。', minAgeWeek: 0, maxAgeWeek: 24, minAgeMonth: 0, maxAgeMonth: 6, durationMin: 5, tags: ['大运动'] },
  { slug: 'soft_ball_kick', title: '仰躺蹬球', description: '仰躺时将软球放脚边，鼓励蹬踢。', purpose: '下肢力量与因果反馈。', minAgeWeek: 16, maxAgeWeek: 36, minAgeMonth: 4, maxAgeMonth: 9, durationMin: 6, materials: '软球', tags: ['大运动'] },
  { slug: 'stair_sup_climb', title: '低阶扶爬', description: '在低矮安全台阶旁扶爬 1-2 级。', purpose: '四肢协调与高度感知。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tips: '确保台阶防滑且全程搀扶。', tags: ['大运动'] },
  { slug: 'parent_back_ride', title: '俯趴亲子趴', description: '家长俯卧，让宝宝趴在上背短暂抬头。', purpose: '增加趴卧趣味与亲子互动。', minAgeWeek: 10, maxAgeWeek: 30, minAgeMonth: 2, maxAgeMonth: 7, durationMin: 5, tags: ['大运动'] },
  { slug: 'ribbon_pull', title: '拉丝带够', description: '固定丝带一端，让宝宝抓拉或够取。', purpose: '上肢拉力与抓握。', minAgeWeek: 20, maxAgeWeek: 44, minAgeMonth: 5, maxAgeMonth: 11, durationMin: 8, materials: '丝带', tags: ['大运动'] },
  { slug: 'couch_cruise_long', title: '长距离扶走', description: '沿稳固沙发扶走 3-4 步，终点放玩具。', purpose: '扶走耐力与目标导向。', minAgeWeek: 42, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 10, tags: ['大运动'] },
];

const FINE: GameDraft[] = [
  { slug: 'palmar_grasp', title: '掌心抓握', description: '把粗棒或大号积木放入掌心，鼓励抓握。', purpose: '练习全掌抓握。', minAgeWeek: 8, maxAgeWeek: 28, minAgeMonth: 2, maxAgeMonth: 7, durationMin: 6, tags: ['精细运动'] },
  { slug: 'radial_palm', title: '桡侧抓握', description: '用细长但安全的物品触碰宝宝手指，鼓励捏取。', purpose: '从全掌向桡侧抓过渡。', minAgeWeek: 12, maxAgeWeek: 32, minAgeMonth: 3, maxAgeMonth: 8, durationMin: 6, tags: ['精细运动'] },
  { slug: 'pincer_block', title: '拇食指捡块', description: '提供大块安全积木，鼓励拇食指捏起。', purpose: '对捏技能。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
  { slug: 'drop_box', title: '投入盒孔', description: '示范把大块物品投入宽口盒。', purpose: '手眼协调与松手控制。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, materials: '宽口盒', tags: ['精细运动'] },
  { slug: 'ring_stack_order', title: '按序套环', description: '从大到小示范套环，协助完成。', purpose: '大小顺序与双手配合。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, materials: '套环玩具', tags: ['精细运动'] },
  { slug: 'peg_board', title: '大钉板插入', description: '把粗钉插入大孔板。', purpose: '对位与腕部稳定。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 8, tags: ['精细运动'] },
  { slug: 'crumple_paper', title: '揉纸团', description: '一起揉软纸团再展开。', purpose: '双手挤压与手指力量。', minAgeWeek: 24, maxAgeWeek: 44, minAgeMonth: 6, maxAgeMonth: 11, durationMin: 6, tags: ['精细运动'] },
  { slug: 'zip_pull', title: '拉拉链练', description: '在家长辅助下拉动大号拉链。', purpose: '手指拉合动作。', minAgeWeek: 44, maxAgeWeek: 52, minAgeMonth: 11, maxAgeMonth: 12, durationMin: 8, materials: '大号拉链板', tags: ['精细运动'] },
  { slug: 'button_push', title: '按按钮玩', description: '玩大号按压发声玩具。', purpose: '食指按压与因果。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 8, tags: ['精细运动'] },
  { slug: 'thread_bead', title: '穿大珠', description: '用粗绳穿大号珠，家长固定一端。', purpose: '双手协调与注视。', minAgeWeek: 44, maxAgeWeek: 52, minAgeMonth: 11, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
  { slug: 'tear_tape', title: '撕胶带边', description: '在桌边贴宽胶带，让宝宝撕起边缘。', purpose: '拇食指撕拉。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 6, tags: ['精细运动'] },
  { slug: 'sponge_squeeze', title: '挤海绵', description: '在浅盆水中挤湿海绵。', purpose: '抓握力量与感官。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tips: '全程看护，防止入口。', tags: ['精细运动'] },
  { slug: 'finger_paint', title: '指印涂鸦', description: '用可食用泥在大纸上点按。', purpose: '手指独立运动。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
  { slug: 'lid_screw', title: '拧瓶盖练', description: '示范拧开大瓶盖，再交给宝宝尝试。', purpose: '旋转腕部动作。', minAgeWeek: 44, maxAgeWeek: 52, minAgeMonth: 11, maxAgeMonth: 12, durationMin: 8, tags: ['精细运动'] },
  { slug: 'tong_pick', title: '夹子夹块', description: '用幼儿安全夹夹软块放入碗。', purpose: '工具性抓握。', minAgeWeek: 44, maxAgeWeek: 52, minAgeMonth: 11, maxAgeMonth: 12, durationMin: 10, materials: '幼儿夹', tags: ['精细运动'] },
  { slug: 'coin_slot', title: '投币口投入', description: '把大片圆形卡片投入竖缝盒。', purpose: '精准投放。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 8, tags: ['精细运动'] },
  { slug: 'brush_stroke', title: '大刷涂鸦', description: '握大刷在水性画上刷涂。', purpose: '腕部挥动与握笔前准备。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
  { slug: 'puzzle_knob', title: '把手拼图', description: '玩 2-3 片把手拼图。', purpose: '旋转与嵌入。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 10, tags: ['精细运动'] },
  { slug: 'finger_song', title: '手指操', description: '唱手指歌谣，依次屈伸各指。', purpose: '手指分化。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 6, tags: ['精细运动'] },
  { slug: 'cup_nest', title: '套杯嵌套', description: '把杯子按大小嵌套。', purpose: '尺寸比较与双手操作。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, materials: '套杯', tags: ['精细运动'] },
];

const LANG: GameDraft[] = [
  { slug: 'consonant_echo', title: '辅音模仿', description: '重复「ba、ma」等音节，等待宝宝模仿。', purpose: '扩展咿呀语库。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 6, tags: ['语言启蒙'] },
  { slug: 'animal_sound', title: '动物叫声', description: '绘本或卡片配合动物叫声，缓慢命名。', purpose: '声音与词汇联结。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 8, materials: '动物卡片', tags: ['语言启蒙'] },
  { slug: 'action_word', title: '动作词配对', description: '做拍手、再见等动作并说出词。', purpose: '动作-词义对应。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'where_is', title: '在哪里', description: '问「球在哪里？」引导看向或指点。', purpose: '理解简单问句。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 6, tags: ['语言启蒙'] },
  { slug: 'book_point', title: '指图应答', description: '问「狗狗呢？」鼓励指认图画。', purpose: '词汇理解。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 8, materials: '硬板书', tags: ['语言启蒙'] },
  { slug: 'rhyme_repeat', title: '押韵短句', description: '重复简短押韵句，留空让宝宝补音。', purpose: '音韵觉察。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'phone_talk', title: '玩具电话', description: '用玩具电话假装通话，轮流说话。', purpose: '对话轮替。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'name_body', title: '身体命名歌', description: '唱拍腿歌，依次摸头、肩、膝并命名。', purpose: '身体词汇与节奏。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'same_diff', title: '一样不一样', description: '展示两个相同与一个不同物品，说「一样/不一样」。', purpose: '早期比较词汇。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'story_chain', title: '连环图讲', description: '用 3 张连环图讲述简单情节。', purpose: '叙事输入。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, tags: ['语言启蒙'] },
  { slug: 'whisper_soft', title: '轻声细语', description: '交替用正常与轻声说话，观察宝宝反应。', purpose: '听觉辨别。', minAgeWeek: 12, maxAgeWeek: 40, minAgeMonth: 3, maxAgeMonth: 10, durationMin: 5, tags: ['语言启蒙'] },
  { slug: 'song_instrument', title: '乐器伴奏', description: '边摇铃边唱固定两句歌。', purpose: '音乐与语言结合。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 8, materials: '摇铃', tags: ['语言启蒙'] },
  { slug: 'yes_no_head', title: '点头摇头', description: '示范点头说「要」，摇头说「不要」。', purpose: '非语言回答。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 6, tags: ['语言启蒙'] },
  { slug: 'label_room', title: '房间指认', description: '抱宝宝指认灯、门、窗并缓慢命名。', purpose: '环境词汇。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 6, tags: ['语言启蒙'] },
  { slug: 'open_shut_word', title: '开关门词', description: '开关盒盖时说「打开/关上」。', purpose: '动词输入。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'photo_name', title: '照片认人', description: '看家人照片并命名关系。', purpose: '社交词汇。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 6, tags: ['语言启蒙'] },
  { slug: 'count_finger', title: '数手指歌', description: '唱数手指歌谣，逐根触碰。', purpose: '数量词启蒙。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'emotion_word', title: '情绪命名', description: '宝宝笑或皱眉时，温和说「开心/不舒服」。', purpose: '情绪词汇。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 5, tags: ['语言启蒙'] },
  { slug: 'follow_one_step', title: '听一步指令', description: '给出「把球给妈妈」等单步指令。', purpose: '理解简单指令。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tags: ['语言启蒙'] },
  { slug: 'babble_record', title: '咿呀回应录', description: '录下宝宝发声并回放，家长再回应。', purpose: '强化发声动机。', minAgeWeek: 12, maxAgeWeek: 44, minAgeMonth: 3, maxAgeMonth: 11, durationMin: 6, tags: ['语言启蒙'] },
];

const COG: GameDraft[] = [
  { slug: 'color_card', title: '色卡配对', description: '展示红、黄、蓝大卡，缓慢命名。', purpose: '颜色觉察。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, materials: '色卡', tags: ['感官认知'] },
  { slug: 'big_small', title: '大小对比', description: '同时展示大小球，说「大/小」。', purpose: '尺寸概念。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'in_out_box', title: '里外探索', description: '把玩具放进盒子再取出，说「里面/外面」。', purpose: '空间词汇。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'scent_jar', title: '闻香瓶', description: '打开安全气味瓶（如香草），短暂闻嗅。', purpose: '嗅觉探索。', minAgeWeek: 20, maxAgeWeek: 44, minAgeMonth: 5, maxAgeMonth: 11, durationMin: 5, tips: '避免刺激性气味。', tags: ['感官认知'] },
  { slug: 'sound_shaker', title: '不同摇铃', description: '摇晃不同材质摇铃，辨别声音。', purpose: '听觉辨别。', minAgeWeek: 12, maxAgeWeek: 40, minAgeMonth: 3, maxAgeMonth: 10, durationMin: 8, tags: ['感官认知'] },
  { slug: 'ice_touch', title: '凉温对比', description: '用凉毛巾与温毛巾轻触手背，观察反应。', purpose: '温度觉察。', minAgeWeek: 24, maxAgeWeek: 44, minAgeMonth: 6, maxAgeMonth: 11, durationMin: 5, tips: '不直接使用冰块。', tags: ['感官认知'] },
  { slug: 'ball_roll_track', title: '滚球轨道', description: '把球放入简易轨道看滚出。', purpose: '因果与预测。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, tags: ['感官认知'] },
  { slug: 'magnet_safe', title: '磁吸体验', description: '用大磁力片吸附，家长演示。', purpose: '吸引力观察。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, materials: '大磁力片', tags: ['感官认知'] },
  { slug: 'nest_bowl', title: '碗碟嵌套', description: '按大小嵌套碗碟。', purpose: '序列与大小。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, tags: ['感官认知'] },
  { slug: 'texture_book', title: '触摸书', description: '翻阅不同材质触摸页。', purpose: '触觉与专注。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 8, materials: '触摸书', tags: ['感官认知'] },
  { slug: 'pop_toy', title: '按泡按压', description: '按压按泡板，观察弹起。', purpose: '手指按压与因果。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'wheel_spin', title: '转轮观察', description: '转动大齿轮玩具，观察旋转。', purpose: '持续视觉追踪。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'match_shape', title: '形状配对', description: '把圆形、方形块放入对应开口。', purpose: '形状识别。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, tags: ['感官认知'] },
  { slug: 'stack_ring', title: '套环顺序', description: '按大小套环，家长口述顺序。', purpose: '序列概念。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 10, tags: ['感官认知'] },
  { slug: 'floating_toy', title: '浮沉观察', description: '在浅盆比较浮与沉玩具。', purpose: '早期科学体验。', minAgeWeek: 30, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tips: '全程看护，浅水。', tags: ['感官认知'] },
  { slug: 'sticky_note', title: '便利贴撕贴', description: '在桌面贴便利贴，让宝宝撕下。', purpose: '粘性与精细结合。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 6, tags: ['感官认知'] },
  { slug: 'flashlight_wall', title: '手电光斑', description: '用手电在墙面移动光斑，宝宝追踪。', purpose: '视觉追踪。', minAgeWeek: 20, maxAgeWeek: 44, minAgeMonth: 5, maxAgeMonth: 11, durationMin: 6, tags: ['感官认知'] },
  { slug: 'sock_match', title: '袜子配对', description: '从两三双袜子中找相同一对。', purpose: '配对概念。', minAgeWeek: 40, maxAgeWeek: 52, minAgeMonth: 10, maxAgeMonth: 12, durationMin: 8, tags: ['感官认知'] },
  { slug: 'rain_stick', title: '雨声筒', description: '缓慢翻转雨声筒听声音变化。', purpose: '听觉与节奏。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 6, materials: '雨声筒', tags: ['感官认知'] },
  { slug: 'busy_board', title: '忙碌板', description: '操作忙碌板上的开关、拉链。', purpose: '多感官问题解决。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 12, materials: '忙碌板', tags: ['感官认知'] },
];

const SOCIAL: GameDraft[] = [
  { slug: 'joint_attention', title: '共同注视', description: '指向有趣物品，确保宝宝与家长同看。', purpose: '建立共同注意。', minAgeWeek: 16, maxAgeWeek: 52, minAgeMonth: 4, maxAgeMonth: 12, durationMin: 6, tags: ['社交'] },
  { slug: 'give_take', title: '递接游戏', description: '把球递给宝宝，再伸手要回。', purpose: '社交来回。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'feeding_doll', title: '喂娃娃', description: '示范给娃娃喂食，让宝宝尝试。', purpose: '象征性游戏。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, materials: '娃娃、玩具勺', tags: ['社交'] },
  { slug: 'care_hug_doll', title: '哄娃娃', description: '轻拍娃娃并说安抚语。', purpose: '共情模仿。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'clap_together', title: '对拍小手', description: '家长和宝宝掌心对拍。', purpose: '同步互动。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 6, tags: ['社交'] },
  { slug: 'high_five', title: '击掌庆祝', description: '完成小任务后击掌。', purpose: '正向强化。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 5, tags: ['社交'] },
  { slug: 'wait_turn', title: '等待轮流', description: '滚球前说「等一下」，再滚出。', purpose: '延迟与轮流。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'share_snack', title: '分享食物', description: '把安全软食分给家人，说「给你」。', purpose: '分享行为。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 8, tips: '仅使用适龄软食。', tags: ['社交'] },
  { slug: 'gentle_touch', title: '温柔触碰', description: '示范轻抚家长手臂，说「轻轻的」。', purpose: '轻柔社交边界。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 6, tags: ['社交'] },
  { slug: 'stop_go_face', title: '停走表情', description: '举手掌停，开手臂走，配合表情。', purpose: '规则游戏。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'mirror_imitate', title: '镜子模仿', description: '对着镜子做表情，让宝宝模仿。', purpose: '表情模仿。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 8, materials: '安全镜', tags: ['社交'] },
  { slug: 'group_clap', title: '全家拍手', description: '家人围坐轮流拍手给宝宝看。', purpose: '多人社交。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'comfort_friend', title: '安慰玩偶', description: '当玩偶「摔倒」时，一起轻拍安慰。', purpose: '安慰行为。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
  { slug: 'wave_hello', title: '见面挥手', description: '每日见面固定挥手问好。', purpose: '问候仪式。', minAgeWeek: 20, maxAgeWeek: 52, minAgeMonth: 5, maxAgeMonth: 12, durationMin: 5, tags: ['社交'] },
  { slug: 'blow_kiss', title: '飞吻互动', description: '示范飞吻，鼓励宝宝尝试。', purpose: '亲昵表达。', minAgeWeek: 32, maxAgeWeek: 52, minAgeMonth: 8, maxAgeMonth: 12, durationMin: 5, tags: ['社交'] },
  { slug: 'handshake_play', title: '握手游戏', description: '轻握宝宝手上下摇动，说「你好」。', purpose: '礼仪模仿。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 5, tags: ['社交'] },
  { slug: 'follow_leader', title: '跟我做', description: '家长做动作，宝宝观察后模仿。', purpose: '社会学习。', minAgeWeek: 28, maxAgeWeek: 52, minAgeMonth: 7, maxAgeMonth: 12, durationMin: 10, tags: ['社交'] },
  { slug: 'clean_up_toy', title: '一起收玩具', description: '唱收玩具歌，把玩具放进篮子。', purpose: '合作与规则。', minAgeWeek: 36, maxAgeWeek: 52, minAgeMonth: 9, maxAgeMonth: 12, durationMin: 10, tags: ['社交'] },
  { slug: 'story_cuddle', title: '拥抱讲故事', description: '怀抱读短书，强调亲密氛围。', purpose: '依恋与倾听。', minAgeWeek: 0, maxAgeWeek: 52, minAgeMonth: 0, maxAgeMonth: 12, durationMin: 10, materials: '硬板书', tags: ['社交'] },
  { slug: 'calm_corner', title: '安静角安抚', description: '情绪烦躁时到安静角轻拍、慢语。', purpose: '情绪调节支持。', minAgeWeek: 24, maxAgeWeek: 52, minAgeMonth: 6, maxAgeMonth: 12, durationMin: 8, tags: ['社交'] },
];

export const GAME_PHASE2_NEW_ITEMS: GameContentPackItem[] = [
  ...buildModuleGames(GameModule.GROSS_MOTOR, GROSS, 510, VERSION, SOURCE),
  ...buildModuleGames(GameModule.FINE_MOTOR, FINE, 610, VERSION, SOURCE),
  ...buildModuleGames(GameModule.LANGUAGE, LANG, 710, VERSION, SOURCE),
  ...buildModuleGames(GameModule.COGNITIVE, COG, 810, VERSION, SOURCE),
  ...buildModuleGames(GameModule.SOCIAL_EMOTIONAL, SOCIAL, 910, VERSION, SOURCE),
];
