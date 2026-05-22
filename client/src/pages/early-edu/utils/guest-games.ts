/**
 * 早教页游客模式示例游戏数据（仅前端展示，不请求后端）。
 */
export interface GuestGameItem {
  id: string
  title: string
  focus: string
  ageLabel: string
  coverImage: string
}

export const GUEST_GAME_SAMPLES: GuestGameItem[] = [
  {
    id: 'guest-hide-seek',
    title: '躲猫猫',
    focus: '观察力 · 反应力',
    ageLabel: '6-18月',
    coverImage: '/assets/guest/game_cover_logic.png',
  },
  {
    id: 'guest-grasping',
    title: '抓握练习',
    focus: '动手能力 · 精细动作',
    ageLabel: '3-12月',
    coverImage: '/assets/guest/game_cover_grasping.png',
  },
  {
    id: 'guest-sound',
    title: '听音辨物',
    focus: '听觉发展 · 认知能力',
    ageLabel: '12-24月',
    coverImage: '/assets/guest/game_cover_sound.png',
  },
  {
    id: 'guest-shape',
    title: '形状配对',
    focus: '认知启蒙 · 逻辑思维',
    ageLabel: '18-36月',
    coverImage: '/assets/guest/game_cover_shape.png',
  },
]
