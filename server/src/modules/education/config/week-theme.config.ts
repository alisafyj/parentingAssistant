/**
 * 早教周主题配置。
 *
 * D-07 已确认：P0 阶段周主题来源为「周龄映射表」，暂不接运营后台。
 */
export interface WeekThemeEntry {
  /** 适用最小周龄（含） */
  fromWeek: number;
  /** 适用最大周龄（含） */
  toWeek: number;
  /** 周主题标题 */
  themeTitle: string;
  /** 周主题说明，用于本周计划主题条 */
  themeDescription: string;
}

export const WEEK_THEME_ENTRIES: WeekThemeEntry[] = [
  {
    fromWeek: 0,
    toWeek: 3,
    themeTitle: '新生儿适应周',
    themeDescription: '温柔陪伴，建立安全感，关注喂养与睡眠节律。',
  },
  {
    fromWeek: 4,
    toWeek: 7,
    themeTitle: '感官启蒙周',
    themeDescription: '用声音、触摸和颜色刺激宝宝探索世界。',
  },
  {
    fromWeek: 8,
    toWeek: 11,
    themeTitle: '抬头与追视周',
    themeDescription: '趴卧与追视有助于颈部力量与视觉发育。',
  },
  {
    fromWeek: 12,
    toWeek: 15,
    themeTitle: '互动回应周',
    themeDescription: '多回应宝宝的表情和声音，促进社交情感联结。',
  },
  {
    fromWeek: 16,
    toWeek: 23,
    themeTitle: '翻身探索周',
    themeDescription: '鼓励翻身与抓取，在安全环境中自由探索。',
  },
  {
    fromWeek: 24,
    toWeek: 35,
    themeTitle: '坐立与语言周',
    themeDescription: '支撑坐立练习，多说话、多唱歌，促进语言萌芽。',
  },
  {
    fromWeek: 36,
    toWeek: 52,
    themeTitle: '爬行与模仿周',
    themeDescription: '爬行、模仿和简单互动游戏，为行走打基础。',
  },
];

/**
 * 根据宝宝当前周龄获取本周主题。
 */
export function resolveWeekTheme(weekNumber: number): {
  themeTitle: string;
  themeDescription: string;
} {
  const matched =
    WEEK_THEME_ENTRIES.find(
      (item) => weekNumber >= item.fromWeek && weekNumber <= item.toWeek,
    ) ?? WEEK_THEME_ENTRIES[WEEK_THEME_ENTRIES.length - 1];

  return {
    themeTitle: matched.themeTitle,
    themeDescription: matched.themeDescription,
  };
}
