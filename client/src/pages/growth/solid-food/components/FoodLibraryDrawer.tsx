/**
 * 辅食食物库抽屉：搜索 + 适龄食物列表。
 */
import { Input, ScrollView, Text, View } from '@tarojs/components'
import type { FoodItemView } from '../../../../api/nutrition'
import styles from '../index.module.scss'
import { FoodAvatar } from './FoodAvatar'

interface InputEvent {
  detail: {
    value: string
  }
}

export interface FoodLibraryDrawerProps {
  keyword: string
  foods: FoodItemView[]
  onKeywordInput: (event: InputEvent) => void
  onSearch: () => void
  onClose: () => void
}

function FoodLibraryCard({ food }: { food: FoodItemView }) {
  return (
    <View className={styles.foodCard}>
      <FoodAvatar name={food.name} category={food.category} size='md' />
      <View className={styles.foodCardBody}>
        <View className={styles.foodCardTop}>
          <Text className={styles.foodCardName}>{food.name}</Text>
          {food.triedCount > 0 ? (
            <View className={styles.triedOnceBadge}>
              <Text>已尝试过</Text>
            </View>
          ) : (
            <View className={styles.newTryBadge}>
              <Text>可尝试</Text>
            </View>
          )}
        </View>
        <View className={styles.tagRow}>
          <Text className={styles.tagChip}>{food.categoryLabel}</Text>
          <Text className={styles.tagChip}>{food.stageLabel}</Text>
          <Text
            className={`${styles.tagChip} ${
              food.allergenLevel === 'medium' ? styles.tagChipWarn : ''
            }`}
          >
            {food.allergenLabel}
          </Text>
        </View>
        {food.introTip ? (
          <Text className={styles.foodCardTip}>{food.introTip}</Text>
        ) : null}
      </View>
    </View>
  )
}

function EmptyHint({ text }: { text: string }) {
  return (
    <View className={styles.emptyHint}>
      <Text>{text}</Text>
    </View>
  )
}

export function FoodLibraryDrawer({
  keyword,
  foods,
  onKeywordInput,
  onSearch,
  onClose,
}: FoodLibraryDrawerProps) {
  return (
    <View className={styles.drawerMask} onClick={onClose}>
      <View className={styles.drawer} catchMove onClick={(event) => event.stopPropagation()}>
        <View className={styles.drawerHandle} />
        <View className={styles.drawerHeader}>
          <View>
            <Text className={styles.drawerTitle}>食物库</Text>
            <Text className={styles.drawerSub}>按月龄筛选，支持搜索食材名称</Text>
          </View>
          <View className={styles.drawerClose} onClick={onClose}>
            <Text>×</Text>
          </View>
        </View>

        <View className={styles.searchBox}>
          <Text className={styles.searchIcon}>⌕</Text>
          <Input
            className={styles.searchInput}
            value={keyword}
            placeholder='搜索食材，如胡萝卜、米粉'
            placeholderClass={styles.searchPlaceholder}
            onInput={onKeywordInput}
            confirmType='search'
            onConfirm={onSearch}
          />
        </View>

        <ScrollView scrollY className={styles.foodList} enhanced showScrollbar={false}>
          <View className={styles.sectionBlock}>
            <View className={styles.sectionHead}>
              <Text className={styles.sectionTitle}>可尝试食物</Text>
              <Text className={styles.sectionCount}>{foods.length} 种</Text>
            </View>
            {foods.length ? (
              foods.map((food) => <FoodLibraryCard key={food.id} food={food} />)
            ) : (
              <EmptyHint text='没有匹配的食材，换个关键词试试' />
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  )
}
