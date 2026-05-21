/**
 * AI 助手页面常量。
 */
import type { AiPresetQuestionCategory } from './types'

export const AI_DISCLAIMER = '本工具仅提供健康科普信息，不构成医疗建议。'

export const AI_PRESET_CATEGORIES: AiPresetQuestionCategory[] = [
  {
    key: 'feeding',
    label: '喂养',
    icon: '🍼',
    questions: [
      '宝宝总是吐奶怎么办？',
      '什么时候开始添加辅食？',
      '母乳喂养需要补钙吗？',
      '宝宝夜奶频繁正常吗？',
      '如何判断宝宝有没有吃饱？',
      '混合喂养怎么安排比较好？',
    ],
  },
  {
    key: 'sleep',
    label: '睡眠',
    icon: '🌙',
    questions: [
      '宝宝白天小睡很短怎么办？',
      '第 8 周宝宝睡眠时间怎么安排？',
      '宝宝夜里频繁醒来正常吗？',
      '如何建立睡前仪式？',
      '宝宝抱睡放下就醒怎么办？',
      '白天睡太多会影响夜觉吗？',
    ],
  },
  {
    key: 'earlyEdu',
    label: '早教',
    icon: '🧸',
    questions: [
      '第 8 周适合做哪些亲子游戏？',
      '宝宝追视练习怎么做？',
      '每天早教游戏玩多久合适？',
      '趴趴练习宝宝不配合怎么办？',
      '怎样和小月龄宝宝说话？',
      '玩具颜色怎么选择？',
    ],
  },
  {
    key: 'poopSkin',
    label: '便便皮肤',
    icon: '🧻',
    questions: [
      '宝宝几天不拉便便正常吗？',
      '尿布疹应该怎么护理？',
      '宝宝脸上起小疹子怎么办？',
      '大便有奶瓣需要担心吗？',
      '宝宝皮肤干燥怎么护理？',
      '便便颜色变化怎么看？',
    ],
  },
  {
    key: 'health',
    label: '健康护理',
    icon: '🛡️',
    questions: [
      '宝宝鼻塞怎么护理？',
      '打疫苗前后要注意什么？',
      '宝宝剪指甲有什么技巧？',
      '宝宝体温多少算发热？',
      '新生儿黄疸怎么观察？',
      '宝宝出门晒太阳要注意什么？',
    ],
  },
]
