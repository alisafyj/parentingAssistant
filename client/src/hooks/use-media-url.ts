/**
 * 订阅 CDN 前缀变化，确保异步拉取配置后 Image 重新渲染
 */
import { useEffect, useState } from 'react'
import { mediaUrl, subscribeMediaCdnBaseUrl } from '../utils/media-url'

export function useMediaUrl(path: string | null | undefined): string {
  const [, version] = useState(0)

  useEffect(() => subscribeMediaCdnBaseUrl(() => version((value) => value + 1)), [])

  return mediaUrl(path)
}
