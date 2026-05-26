/**
 * 带 CDN 前缀解析的 Image，TabBar /assets/icons 保持本地路径。
 */
import { Image, type ImageProps } from '@tarojs/components'
import { useMediaUrl } from '../../../hooks/use-media-url'

export type MediaImageProps = ImageProps

export function MediaImage({ src, ...rest }: MediaImageProps) {
  const rawSrc = typeof src === 'string' ? src : ''
  const resolvedSrc = useMediaUrl(rawSrc)

  return <Image {...rest} src={resolvedSrc || rawSrc} />
}
