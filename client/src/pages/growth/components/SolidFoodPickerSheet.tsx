/**
 * 喂养记录 - 辅食食物库选择半屏
 */
import { Input, ScrollView, Text, View } from '@tarojs/components'
import type { FoodItemView } from '../../../api/nutrition'
import { FoodAvatar } from '../solid-food/components/FoodAvatar'
import type { GrowthInputEvent } from '../types'
import styles from '../index.module.scss'

export interface SolidFoodPickerSheetProps {
  open: boolean
  keyword: string
  foods: FoodItemView[]
  recentFoods: FoodItemView[]
  loading: boolean
  onKeywordChange: (value: string) => void
  onSearch: () => void
  onSelect: (food: FoodItemView) => void
  onCustom: () => void
  onClose: () => void
}

function FoodPickRow({
  food,
  onSelect,
}: {
  food: FoodItemView
  onSelect: (food: FoodItemView) => void
}) {
  return (
    <View className={styles.solidFoodPickRow} onClick={() => onSelect(food)}>
      <FoodAvatar
        name={food.name}
        category={food.category}
        imageUrl={food.imageUrl}
        size='sm'
      />
      <View className={styles.solidFoodPickBody}>
        <Text className={styles.solidFoodPickName}>{food.name}</Text>
        <Text className={styles.solidFoodPickMeta}>
          {food.categoryLabel}
          {(Number(food.triedCount) || 0) > 0 ? ` · 已尝试 ${food.triedCount} 次` : ' · 可尝试'}
        </Text>
      </View>
      <Text className={styles.solidFoodPickAction}>选择</Text>
    </View>
  )
}

export function SolidFoodPickerSheet({
  open,
  keyword,
  foods,
  recentFoods,
  loading,
  onKeywordChange,
  onSearch,
  onSelect,
  onCustom,
  onClose,
}: SolidFoodPickerSheetProps) {
  if (!open) {
    return null
  }

  return (
    <View className={styles.solidFoodPickerMask} catchMove onClick={onClose}>
      <View className={styles.solidFoodPickerPanel} catchMove onClick={(event) => event.stopPropagation()}>
        <View className={styles.solidFoodPickerHandle} />
        <View className={styles.solidFoodPickerHeader}>
          <Text className={styles.solidFoodPickerTitle}>从食物库选择</Text>
          <View className={styles.solidFoodPickerClose} onClick={onClose}>
            <Text>×</Text>
          </View>
        </View>
        <Text className={styles.solidFoodPickerSub}>按月龄筛选，与辅食计划共用同一食物库</Text>

        <View className={styles.solidFoodSearchBox}>
          <Text className={styles.solidFoodSearchIcon}>⌕</Text>
          <Input
            className={styles.solidFoodSearchInput}
            value={keyword}
            placeholder='搜索，如胡萝卜、米粉'
            onInput={(event: GrowthInputEvent) => onKeywordChange(event.detail.value)}
            confirmType='search'
            onConfirm={onSearch}
          />
        </View>

        <ScrollView scrollY className={styles.solidFoodPickList} enhanced showScrollbar={false}>
          {recentFoods.length && !keyword.trim() ? (
            <View className={styles.solidFoodPickSection}>
              <Text className={styles.solidFoodPickSectionTitle}>最近常吃</Text>
              {recentFoods.map((food) => (
                <FoodPickRow key={`recent-${food.id}`} food={food} onSelect={onSelect} />
              ))}
            </View>
          ) : null}

          <View className={styles.solidFoodPickSection}>
            <Text className={styles.solidFoodPickSectionTitle}>
              {keyword.trim() ? '搜索结果' : '全部食物'}
            </Text>
            {loading ? (
              <Text className={styles.solidFoodPickEmpty}>加载中…</Text>
            ) : foods.length ? (
              foods.map((food) => <FoodPickRow key={food.id} food={food} onSelect={onSelect} />)
            ) : (
              <Text className={styles.solidFoodPickEmpty}>没有匹配的食材</Text>
            )}
          </View>
        </ScrollView>

        <View className={styles.solidFoodCustomEntry} onClick={onCustom}>
          <Text>不在库里？手动输入其他食物 ›</Text>
        </View>
      </View>
    </View>
  )
}
