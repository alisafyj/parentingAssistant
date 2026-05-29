/**
 * 辅食食物库抽屉：搜索 + 适龄食物列表。
 */
import { Input, ScrollView, Text, View } from '@tarojs/components'
import type { FoodItemView } from '../../../../api/nutrition'
import { reactionLabel } from '../utils/solid-food-format'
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
  /** 已尝试食物：跳转排敏记录详情 */
  onViewTrialRecord: (food: FoodItemView) => void
  /** 打开全部排敏记录列表 */
  onOpenAllTrials: () => void
  /** 补录已尝试 */
  onLogTrial: (food: FoodItemView) => void
}

function FoodLibraryCard({
  food,
  onViewTrialRecord,
  onLogTrial,
}: {
  food: FoodItemView
  onViewTrialRecord: (food: FoodItemView) => void
  onLogTrial: (food: FoodItemView) => void
}) {
  const tried = (Number(food.triedCount) || 0) > 0

  return (
    <View className={styles.foodCard}>
      <FoodAvatar
        name={food.name}
        category={food.category}
        imageUrl={food.imageUrl}
        size='md'
      />
      <View className={styles.foodCardBody}>
        <View className={styles.foodCardTop}>
          <Text className={styles.foodCardName}>{food.name}</Text>
          {tried ? (
            <View className={styles.triedBadge}>
              <Text>{`已尝试 ${Math.max(0, Number(food.triedCount) || 0)} 次`}</Text>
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
        {tried ? (
          <View className={styles.foodCardTrialRow}>
            <Text className={styles.foodCardTrialMeta}>
              {`最近反应：${reactionLabel(food.lastReaction)}`}
            </Text>
            <View className={styles.foodCardInlineActions}>
              <View
                className={styles.foodCardInlineLink}
                onClick={(event) => {
                  event.stopPropagation()
                  onViewTrialRecord(food)
                }}
              >
                <Text>查看记录 ›</Text>
              </View>
              <Text className={styles.foodCardInlineDivider}>·</Text>
              <View
                className={styles.foodCardInlineLink}
                onClick={(event) => {
                  event.stopPropagation()
                  onLogTrial(food)
                }}
              >
                <Text>再记一次</Text>
              </View>
            </View>
          </View>
        ) : (
          <View className={styles.foodCardLogRow}>
            <View
              className={styles.foodCardInlineLink}
              onClick={(event) => {
                event.stopPropagation()
                onLogTrial(food)
              }}
            >
              <Text>忘记记录了？补录已尝试 ›</Text>
            </View>
          </View>
        )}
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
  onViewTrialRecord,
  onOpenAllTrials,
  onLogTrial,
}: FoodLibraryDrawerProps) {
  const triedCount = foods.filter((food) => food.triedCount > 0).length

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

        {triedCount > 0 ? (
          <View
            className={styles.foodLibraryTrialsEntry}
            onClick={() => {
              onClose()
              onOpenAllTrials()
            }}
          >
            <Text className={styles.foodLibraryTrialsEntryText}>
              已有 {triedCount} 种食物尝试过 · 查看全部排敏记录 ›
            </Text>
          </View>
        ) : null}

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
              foods.map((food) => (
                <FoodLibraryCard
                  key={food.id}
                  food={food}
                  onViewTrialRecord={onViewTrialRecord}
                  onLogTrial={onLogTrial}
                />
              ))
            ) : (
              <EmptyHint text='没有匹配的食材，换个关键词试试' />
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  )
}
