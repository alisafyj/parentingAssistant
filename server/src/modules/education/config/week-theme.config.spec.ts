import { resolveWeekTheme, WEEK_THEME_ENTRIES } from './week-theme.config';

describe('resolveWeekTheme', () => {
  it('按周龄命中对应主题', () => {
    expect(resolveWeekTheme(12).themeTitle).toBe('互动回应周');
  });

  it('超过映射范围时回退到最后一个主题', () => {
    const last = WEEK_THEME_ENTRIES[WEEK_THEME_ENTRIES.length - 1];

    expect(resolveWeekTheme(999).themeTitle).toBe(last.themeTitle);
  });
});
