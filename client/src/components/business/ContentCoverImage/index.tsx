/**
 * 内容封面图：支持独立封面、加载失败兜底和轻动画。
 */
import { Text, View } from '@tarojs/components'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { MediaImage } from '../../base/MediaImage'
import { useMediaUrl } from '../../../hooks/use-media-url'
import styles from './index.module.scss'

export interface ContentCoverImageProps {
  src?: string | null
  fallbackText: string
  imageClassName: string
  wrapClassName?: string
  animated?: boolean
  /** 默认 aspectFit，完整展示封面原比例 */
  mode?: 'aspectFit' | 'aspectFill' | 'widthFix'
}

export function ContentCoverImage({
  src,
  fallbackText,
  imageClassName,
  wrapClassName = '',
  animated = false,
  mode = 'aspectFit',
}: ContentCoverImageProps) {
  const resolvedSrc = useMediaUrl(src?.trim() ?? '')
  const initialSrc = useMemo(() => resolvedSrc, [resolvedSrc])
  const [currentSrc, setCurrentSrc] = useState(initialSrc)
  const [failed, setFailed] = useState(!initialSrc)

  useEffect(() => {
    setCurrentSrc(resolvedSrc)
    setFailed(!resolvedSrc)
  }, [resolvedSrc])

  const handleError = useCallback(() => {
    setFailed(true)
  }, [])

  if (failed) {
    return (
      <View className={`${styles.fallback} ${wrapClassName}`.trim()}>
        <Text className={styles.fallbackText}>{fallbackText}</Text>
      </View>
    )
  }

  return (
    <MediaImage
      className={`${imageClassName} ${animated ? styles.float : ''}`.trim()}
      src={currentSrc}
      mode={mode}
      onError={handleError}
    />
  )
}
