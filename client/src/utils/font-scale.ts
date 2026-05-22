/**
 * 全局字体大小偏好。
 *
 * 通过页面根节点附加 className 生效，先覆盖核心阅读容器的基础字号。
 */
export type AppFontScale = 'small' | 'medium' | 'large'

export const FONT_SCALE_LABEL_MAP: Record<AppFontScale, string> = {
  small: '小',
  medium: '标准',
  large: '大',
}

export const FONT_SCALE_CLASS_MAP: Record<AppFontScale, string> = {
  small: 'appFontScaleSmall',
  medium: 'appFontScaleMedium',
  large: 'appFontScaleLarge',
}

export function normalizeFontScale(value: unknown): AppFontScale {
  return value === 'small' || value === 'large' || value === 'medium'
    ? value
    : 'medium'
}
