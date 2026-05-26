/**
 * 内容封面图：支持独立封面、加载失败兜底和轻动画。
 */
import { Image, Text, View } from '@tarojs/components'
import { useCallback, useEffect, useMemo, useState } from 'react'
import styles from './index.module.scss'

export interface ContentCoverImageProps {
  src?: string | null
  fallbackText: string
  imageClassName: string
  wrapClassName?: string
  animated?: boolean
}

export function ContentCoverImage({
  src,
  fallbackText,
  imageClassName,
  wrapClassName = '',
  animated = false,
}: ContentCoverImageProps) {
  const initialSrc = useMemo(() => src?.trim() ?? '', [src])
  const [currentSrc, setCurrentSrc] = useState(initialSrc)
  const [failed, setFailed] = useState(!initialSrc)

  useEffect(() => {
    setCurrentSrc(initialSrc)
    setFailed(!initialSrc)
  }, [initialSrc])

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
    <Image
      className={`${imageClassName} ${animated ? styles.float : ''}`.trim()}
      src={currentSrc}
      mode='aspectFill'
      onError={handleError}
    />
  )
}
