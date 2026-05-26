/**
 * 带 CDN 前缀解析的 Image；仅 /assets/content/ 走 CDN，其余本地路径原样使用。
 */
import { Image, type ImageProps } from '@tarojs/components'
import { useMediaUrl } from '../../../hooks/use-media-url'

export type MediaImageProps = ImageProps

export function MediaImage({ src, ...rest }: MediaImageProps) {
  const rawSrc = typeof src === 'string' ? src : ''
  const resolvedSrc = useMediaUrl(rawSrc)

  return <Image {...rest} src={resolvedSrc || rawSrc} />
}
