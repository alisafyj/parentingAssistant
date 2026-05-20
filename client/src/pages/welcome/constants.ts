/**
 * 欢迎页静态资源与价值点文案
 */
export const LOGIN_IMG = '/assets/login'

export function loginPng(file: string): string {
  return `${LOGIN_IMG}/${file}`
}

export const WELCOME_VALUE_ITEMS = [
  {
    key: 'sync',
    title: '与宝宝当前周龄同步',
    subtitle: '内容精准推送',
    iconClassKey: 'iconPink' as const,
    iconSrc: loginPng('icon_sync.png'),
  },
  {
    key: 'growth',
    title: '记录生长曲线',
    subtitle: '数据安全云同步',
    iconClassKey: 'iconBlue' as const,
    iconSrc: loginPng('icon_data.png'),
  },
  {
    key: 'remind',
    title: '订阅疫苗、儿保等',
    subtitle: '重要提醒',
    iconClassKey: 'iconYellow' as const,
    iconSrc: loginPng('icon_reminder.png'),
  },
] as const
