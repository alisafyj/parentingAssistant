/**
 * 辅食食物库抽屉。
 */
import { Input, ScrollView, Text, View } from '@tarojs/components'
import type { FoodItemView } from '../../../../api/nutrition'
import styles from '../index.module.scss'

interface InputEvent {
  detail: {
    value: string
  }
}

export interface FoodLibraryDrawerProps {
  keyword: string
  foods: FoodItemView[]
  triedFoods: FoodItemView[]
  onKeywordInput: (event: InputEvent) => void
  onSearch: () => void
  onClose: () => void
}

export function FoodLibraryDrawer({
  keyword,
  foods,
  triedFoods,
  onKeywordInput,
  onSearch,
  onClose,
}: FoodLibraryDrawerProps) {
  return (
    <View className={styles.drawerMask} onClick={onClose}>
      <View className={styles.drawer} catchMove onClick={(event) => event.stopPropagation()}>
        <View className={styles.drawerHeader}>
          <Text>食物库</Text>
          <Text onClick={onClose}>×</Text>
        </View>
        <View className={styles.searchRow}>
          <Input
            value={keyword}
            placeholder='搜索食材'
            onInput={onKeywordInput}
            confirmType='search'
          />
          <Text onClick={onSearch}>搜索</Text>
        </View>
        <Text className={styles.sectionTitle}>已尝试食物</Text>
        <ScrollView scrollY className={styles.foodList}>
          {triedFoods.map((food) => (
            <View key={`tried-${food.id}`} className={styles.foodItem}>
              <Text>{food.name}</Text>
              <Text>
                {food.triedCount} 次 · {food.allergenLabel}
              </Text>
            </View>
          ))}
          <Text className={styles.sectionTitle}>可尝试食物</Text>
          {foods.map((food) => (
            <View key={food.id} className={styles.foodItem}>
              <Text>{food.name}</Text>
              <Text>
                {food.categoryLabel} · {food.stageLabel}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  )
}
