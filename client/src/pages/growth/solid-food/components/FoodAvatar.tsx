/**
 * 辅食食材 emoji 头像，支持多种尺寸。
 */
import { Text, View } from '@tarojs/components'
import type { FoodCategory } from '../../../../api/nutrition'
import { getFoodAvatarMeta } from '../food-avatar'
import styles from '../index.module.scss'

export type FoodAvatarSize = 'sm' | 'md' | 'lg'

export interface FoodAvatarProps {
  name: string
  category?: FoodCategory | null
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
  size = 'md',
  showNewBadge = false,
  className = '',
}: FoodAvatarProps) {
  const meta = getFoodAvatarMeta(name, category)

  return (
    <View
      className={`${styles.foodAvatar} ${SIZE_CLASS[size]} ${className}`.trim()}
      style={{ background: meta.bg, color: meta.tone }}
    >
      <Text className={styles.foodAvatarEmoji}>{meta.emoji}</Text>
      {showNewBadge ? (
        <View className={styles.foodAvatarNewBadge}>
          <Text>新</Text>
        </View>
      ) : null}
    </View>
  )
}
