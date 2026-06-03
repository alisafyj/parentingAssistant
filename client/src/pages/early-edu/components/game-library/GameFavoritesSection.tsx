/**
 * 游戏库顶部：本机亲子游戏收藏列表（Storage，按宝宝维度）。
 */
import { Text, View } from '@tarojs/components'
import type { EducationGameFavoriteSnapshot } from '../../../../utils/education-game-favorites'
import styles from '../../index.module.scss'

export interface GameFavoritesSectionProps {
  favorites: EducationGameFavoriteSnapshot[]
  onOpen: (gameId: string) => void
  onToggle: (item: EducationGameFavoriteSnapshot) => void
}

export function GameFavoritesSection({
  favorites,
  onOpen,
  onToggle,
}: GameFavoritesSectionProps) {
  if (favorites.length === 0) {
    return null
  }

  return (
    <View className={styles.prenatalFavSection}>
      <Text className={styles.sectionTitle}>我的收藏（本机）</Text>
      <Text className={styles.prenatalFavHint}>
        在游戏卡片或详情点 ☆ 收藏；数据保存在本机，换设备不同步，也不是打卡记录。
      </Text>
      {favorites.map((item) => (
        <View
          key={item.gameId}
          className={styles.gameFavRow}
          onClick={() => onOpen(item.gameId)}
        >
          <View className={styles.gameFavCopy}>
            <Text className={styles.gameFavTitle}>{item.title}</Text>
            <Text className={styles.gameFavMeta}>{item.moduleLabel}</Text>
          </View>
          <Text
            className={styles.gameFavStar}
            onClick={(event) => {
              event.stopPropagation()
              onToggle(item)
            }}
          >
            ★
          </Text>
        </View>
      ))}
    </View>
  )
}
