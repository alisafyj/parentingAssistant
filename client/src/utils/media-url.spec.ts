import { describe, expect, it } from 'vitest'
import { mediaUrl, setMediaCdnBaseUrl } from './media-url'

describe('mediaUrl', () => {
  it('拼接 CDN 前缀', () => {
    setMediaCdnBaseUrl('https://xiaoyouyuer.tos-cn-beijing.volces.com')
    expect(mediaUrl('/assets/home/icon.png')).toBe(
      'https://xiaoyouyuer.tos-cn-beijing.volces.com/assets/home/icon.png',
    )
  })

  it('TabBar 图标保持本地', () => {
    setMediaCdnBaseUrl('https://xiaoyouyuer.tos-cn-beijing.volces.com')
    expect(mediaUrl('/assets/icons/tab-home.svg')).toBe('/assets/icons/tab-home.svg')
  })

  it('不修改 UUID 等非资源字符串', () => {
    setMediaCdnBaseUrl('https://xiaoyouyuer.tos-cn-beijing.volces.com')
    expect(mediaUrl('dc510cc8-49d8-4a26-a253-6992c1d273a2')).toBe(
      'dc510cc8-49d8-4a26-a253-6992c1d273a2',
    )
  })
})
