/**
 * 辅食食材头像：优先 CDN 插画，失败或无图时回退 emoji。
 */
import { Text, View } from '@tarojs/components'
import { useCallback, useEffect, useState } from 'react'
import { MediaImage } from '../../../../components/base/MediaImage'
import { useMediaUrl } from '../../../../hooks/use-media-url'
import type { FoodCategory } from '../../../../api/nutrition'
import { getFoodAvatarMeta } from '../food-avatar'
import styles from '../index.module.scss'

export type FoodAvatarSize = 'sm' | 'md' | 'lg'

export interface FoodAvatarProps {
  name: string
  category?: FoodCategory | null
  imageUrl?: string | null
  size?: FoodAvatarSize
  showNewBadge?: boolean
  className?: string
}

const SIZE_CLASS: Record<FoodAvatarSize, string> = {
  sm: styles.foodAvatarSm,
  md: styles.foodAvatarMd,
  lg: styles.foodAvatarLg,
}

export function FoodAvatar({
  name,
  category,
  imageUrl,
  size = 'md',
  showNewBadge = false,
  className = '',
}: FoodAvatarProps) {
  const meta = getFoodAvatarMeta(name, category)
  const resolvedSrc = useMediaUrl(imageUrl?.trim() ?? '')
  const [showImage, setShowImage] = useState(Boolean(resolvedSrc))

  useEffect(() => {
    setShowImage(Boolean(resolvedSrc))
  }, [resolvedSrc])

  const handleImageError = useCallback(() => {
    setShowImage(false)
  }, [])

  return (
    <View
      className={`${styles.foodAvatar} ${SIZE_CLASS[size]} ${className}`.trim()}
      style={showImage ? undefined : { background: meta.bg, color: meta.tone }}
    >
      {showImage ? (
        <MediaImage
          className={styles.foodAvatarImage}
          src={resolvedSrc}
          mode='aspectFill'
          onError={handleImageError}
        />
      ) : (
        <Text className={styles.foodAvatarEmoji}>{meta.emoji}</Text>
      )}
      {showNewBadge ? (
        <View className={styles.foodAvatarNewBadge}>
          <Text>新</Text>
        </View>
      ) : null}
    </View>
  )
}
