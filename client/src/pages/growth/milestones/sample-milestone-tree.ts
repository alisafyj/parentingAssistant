/**
 * 里程碑技能树游客示例数据。
 */
import type { MilestoneTreeView } from '../../../api/growth'

const SOURCE_NOTE = '参考 AAP/WHO 婴幼儿发展资料整理，仅作成长记录与科普参考。'

export const GUEST_MILESTONE_TREE: MilestoneTreeView = {
  mode: 'normal',
  baby: {
    id: 'guest-baby',
    name: '小汤圆',
    weekNumber: 28,
    ageLabel: '7个月第1周',
  },
  summary: {
    achievedCount: 12,
    totalCount: 25,
    currentWeekRecommendedCount: 4,
  },
  abilities: [
    {
      type: 'gross_motor',
      label: '大运动',
      themeColor: '#f47a64',
      achievedCount: 3,
      totalCount: 5,
      nodes: [
        node('guest-gross-1', '会抬头', '趴卧时可以短暂抬头。', 'gross_motor', '🐣', '2月', 'achieved'),
        node('guest-gross-2', '会翻身', '能从仰卧尝试翻到侧身或俯卧。', 'gross_motor', '🤸', '5月', 'achieved'),
        node('guest-gross-3', '能坐稳', '在看护下可以较稳定地坐一会儿。', 'gross_motor', '🧸', '7月', 'recommended'),
        node('guest-gross-4', '会爬行', '用手臂和腿配合向前移动。', 'gross_motor', '🐢', '9月', 'locked'),
        node('guest-gross-5', '扶站', '扶着栏杆或家具尝试站起来。', 'gross_motor', '🌱', '10月', 'locked'),
      ],
    },
    {
      type: 'fine_motor',
      label: '精细运动',
      themeColor: '#5aa9e6',
      achievedCount: 3,
      totalCount: 5,
      nodes: [
        node('guest-fine-1', '小手张开', '小手开始更自然地张开和挥动。', 'fine_motor', '🖐️', '2月', 'achieved'),
        node('guest-fine-2', '会抓握', '能把轻巧物品握在手里一会儿。', 'fine_motor', '✊', '4月', 'achieved'),
        node('guest-fine-3', '主动拿玩具', '看到喜欢的玩具，会伸手去够。', 'fine_motor', '🧩', '6月', 'achieved'),
        node('guest-fine-4', '换手拿物', '把玩具从一只手换到另一只手。', 'fine_motor', '🤲', '7月', 'recommended'),
        node('guest-fine-5', '拇食指捏取', '用拇指和食指捏起小块食物。', 'fine_motor', '👌', '10月', 'locked'),
      ],
    },
    {
      type: 'cognitive',
      label: '感官认知',
      themeColor: '#f2bd3a',
      achievedCount: 2,
      totalCount: 5,
      nodes: [
        node('guest-cog-1', '注视追踪', '会盯着人脸或玩具看。', 'cognitive', '👀', '1月', 'achieved'),
        node('guest-cog-2', '寻找声音', '听到熟悉声音时会转头。', 'cognitive', '🔔', '3月', 'achieved'),
        node('guest-cog-3', '探索物品', '用看、摸、啃认识安全物品。', 'cognitive', '🔍', '5月', 'open'),
        node('guest-cog-4', '敲打玩具', '观察声音和动作的关系。', 'cognitive', '🥁', '7月', 'recommended'),
        node('guest-cog-5', '找藏起物品', '尝试寻找被盖住的玩具。', 'cognitive', '🧠', '10月', 'locked'),
      ],
    },
    {
      type: 'language',
      label: '语言启蒙',
      themeColor: '#7fbd6a',
      achievedCount: 2,
      totalCount: 5,
      nodes: [
        node('guest-lang-1', '咿呀发声', '发出咕咕声、啊啊声。', 'language', '💬', '2月', 'achieved'),
        node('guest-lang-2', '笑出声', '被逗笑时发出清楚笑声。', 'language', '😄', '4月', 'achieved'),
        node('guest-lang-3', '发出单音', '反复发出 ba、ma 等音节。', 'language', '🗣️', '7月', 'recommended'),
        node('guest-lang-4', '回应名字', '听到名字时转头或看向你。', 'language', '📣', '9月', 'locked'),
        node('guest-lang-5', '模仿发音', '模仿大人的语调或音节。', 'language', '🎙️', '11月', 'locked'),
      ],
    },
    {
      type: 'social_emotional',
      label: '社交',
      themeColor: '#9b7be8',
      achievedCount: 2,
      totalCount: 5,
      nodes: [
        node('guest-social-1', '社交性微笑', '看到熟悉的人会回应式微笑。', 'social_emotional', '😊', '2月', 'achieved'),
        node('guest-social-2', '喜欢互动', '期待你逗他、回应他。', 'social_emotional', '💞', '4月', 'achieved'),
        node('guest-social-3', '区分熟悉人', '面对熟悉照顾者更安心。', 'social_emotional', '👨‍👩‍👧', '7月', 'recommended'),
        node('guest-social-4', '喜欢躲猫猫', '期待反复出现和消失的互动。', 'social_emotional', '🙈', '9月', 'locked'),
        node('guest-social-5', '挥手再见', '模仿挥手或拍手。', 'social_emotional', '👋', '11月', 'locked'),
      ],
    },
  ],
}

function node(
  id: string,
  title: string,
  description: string,
  abilityType: MilestoneTreeView['abilities'][number]['type'],
  icon: string,
  ageMonthLabel: string,
  status: 'achieved' | 'recommended' | 'locked' | 'open',
) {
  return {
    id,
    milestoneCode: id,
    title,
    description,
    abilityType,
    suggestedStartWeek: 1,
    suggestedEndWeek: 52,
    ageMonthLabel,
    icon,
    importance: status === 'recommended' ? 5 : 4,
    sortOrder: 1,
    sourceNote: SOURCE_NOTE,
    status,
    locked: status === 'locked',
    achievedDate: status === 'achieved' ? '2026-05-25' : null,
    note: status === 'achieved' ? '示例记录' : null,
  }
}
