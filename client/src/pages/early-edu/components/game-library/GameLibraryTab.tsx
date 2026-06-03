/**
 * Tab2：游戏库。
 */
import { Input, ScrollView, Text, View } from '@tarojs/components'
import type { GameListItemView, GameModule } from '../../../../api/education'
import { ContentCoverImage } from '../../../../components/business/ContentCoverImage'
import type { EducationGameFavoriteSnapshot } from '../../../../utils/education-game-favorites'
import { AGE_RANGE_OPTIONS, MODULE_EMOJI, MODULE_FILTER_OPTIONS } from '../../constants'
import { GameFavoritesSection } from './GameFavoritesSection'
import styles from '../../index.module.scss'

export interface GameLibraryTabProps {
  favorites?: EducationGameFavoriteSnapshot[]
  games: GameListItemView[]
  selectedAgeKey: string
  selectedModule?: GameModule
  keyword: string
  previewMode?: boolean
  previewNotice?: string | null
  onAgeChange: (key: string) => void
  onModuleChange: (module?: GameModule) => void
  onKeywordChange: (value: string) => void
  onOpenGame: (gameId: string) => void
  onToggleBookmark?: (game: GameListItemView) => void
  onToggleFavoriteSnapshot?: (item: EducationGameFavoriteSnapshot) => void
}

export function GameLibraryTab({
  favorites = [],
  games,
  selectedAgeKey,
  selectedModule,
  keyword,
  previewMode = false,
  previewNotice,
  onAgeChange,
  onModuleChange,
  onKeywordChange,
  onOpenGame,
  onToggleBookmark,
  onToggleFavoriteSnapshot,
}: GameLibraryTabProps) {
  return (
    <View>
      {!previewMode && favorites.length > 0 ? (
        <GameFavoritesSection
          favorites={favorites}
          onOpen={onOpenGame}
          onToggle={(item) => onToggleFavoriteSnapshot?.(item)}
        />
      ) : null}
      {previewMode && previewNotice ? (
        <View className={styles.previewBanner}>
          <Text className={styles.previewBannerText}>{previewNotice}</Text>
        </View>
      ) : null}
      <View className={styles.libraryHero}>
        <View>
          <Text className={styles.libraryTitle}>
            {previewMode ? '新生儿预习' : '游戏库'}
          </Text>
          <Text className={styles.librarySub}>
            {previewMode
              ? '提前了解 0–3 个月亲子游戏 · 出生后再加入计划'
              : '科学游戏 · 快乐成长'}
          </Text>
        </View>
        <Text className={styles.libraryBaby}>{previewMode ? '🤰' : '👶'}</Text>
      </View>

      <View className={styles.searchBox}>
        <Text className={styles.searchIcon}>⌕</Text>
        <Input
          className={styles.searchInput}
          value={keyword}
          placeholder='搜索游戏名称'
          onInput={(e) => onKeywordChange(e.detail.value)}
        />
      </View>

      <ScrollView className={styles.ageScroll} scrollX enhanced showScrollbar={false}>
        <View className={styles.ageList}>
          {AGE_RANGE_OPTIONS.map((item) => (
            <View
              key={item.key}
              className={`${styles.ageChip} ${
                selectedAgeKey === item.key ? styles.ageChipActive : ''
              }`}
              onClick={() => onAgeChange(item.key)}
            >
              <Text>{item.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <ScrollView className={styles.moduleScroll} scrollX enhanced showScrollbar={false}>
        <View className={styles.moduleList}>
          {MODULE_FILTER_OPTIONS.map((item) => {
            const active = selectedModule === item.module
            return (
              <View
                key={item.module}
                className={`${styles.moduleChip} ${active ? styles.moduleChipActive : ''}`}
                onClick={() => onModuleChange(active ? undefined : item.module)}
              >
                <Text>{MODULE_EMOJI[item.module]}</Text>
                <Text>{item.label}</Text>
                {active ? <Text>✓</Text> : null}
              </View>
            )
          })}
        </View>
      </ScrollView>

      <View className={styles.gameGrid}>
        {games.map((game) => (
          <View key={game.id} className={styles.gameCard} onClick={() => onOpenGame(game.id)}>
            <View className={styles.gameCover}>
              <ContentCoverImage
                src={game.coverImage}
                fallbackText={MODULE_EMOJI[game.module]}
                imageClassName={styles.gameCoverImage}
                wrapClassName={styles.gameCoverEmoji}
                animated
              />
            </View>
            <View className={styles.gameCardBody}>
              <Text className={styles.gameTitle}>{game.title}</Text>
              <View className={styles.gameTag}>
                <Text>{MODULE_EMOJI[game.module]} {game.moduleLabel}</Text>
              </View>
              {!previewMode ? (
                <Text
                  className={`${styles.bookmark} ${
                    game.isBookmarked ? styles.bookmarkActive : ''
                  }`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onToggleBookmark?.(game)
                  }}
                >
                  {game.isBookmarked ? '★' : '☆'}
                </Text>
              ) : (
                <Text className={styles.previewTag}>预习</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
