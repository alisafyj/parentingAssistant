import { describe, expect, it } from 'vitest'
import { mediaUrl, setMediaCdnBaseUrl } from './media-url'

describe('mediaUrl', () => {
  const cdn = 'https://xiaoyouyuer.tos-cn-beijing.volces.com'

  it('games/foods 拼接 CDN 前缀', () => {
    setMediaCdnBaseUrl(cdn)
    expect(mediaUrl('/assets/content/games/yuyanqimeng/lang_action_word_w024_w052.jpg')).toBe(
      `${cdn}/assets/content/games/yuyanqimeng/lang_action_word_w024_w052.jpg`,
    )
    expect(mediaUrl('/assets/content/games/a/cover.png')).toBe(
      `${cdn}/assets/content/games/a/cover.png`,
    )
    expect(mediaUrl('/assets/content/foods/dairy/food_cheese_soft.jpg')).toBe(
      `${cdn}/assets/content/foods/dairy/food_cheese_soft.jpg`,
    )
  })

  it('胎教封面走包内路径，避免 CDN 未上传 404', () => {
    setMediaCdnBaseUrl(cdn)
    expect(mediaUrl('/assets/content/prenatal/edu/prenatal_edu_w28_music.png')).toBe(
      '/assets/content/prenatal/edu/prenatal_edu_w28_music.png',
    )
  })

  it('UI 静态图保持本地路径', () => {
    setMediaCdnBaseUrl(cdn)
    expect(mediaUrl('/assets/home/icon.png')).toBe('/assets/home/icon.png')
    expect(mediaUrl('/assets/icons/tab-home.svg')).toBe('/assets/icons/tab-home.svg')
    expect(mediaUrl('/assets/guest/hero.png')).toBe('/assets/guest/hero.png')
  })

  it('不修改 UUID 等非资源字符串', () => {
    setMediaCdnBaseUrl(cdn)
    expect(mediaUrl('dc510cc8-49d8-4a26-a253-6992c1d273a2')).toBe(
      'dc510cc8-49d8-4a26-a253-6992c1d273a2',
    )
  })
})
