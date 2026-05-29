/**
 * 食物库补录半屏：事后记录已尝试食物。
 */
import { Input, Picker, ScrollView, Text, Textarea, View } from '@tarojs/components'
import { useEffect, useMemo, useState } from 'react'
import type { FoodItemView, SolidFoodReaction } from '../../../../api/nutrition'
import type { GrowthPickerEvent } from '../../types'
import {
  combineDateTimeToIso,
  formatGramInputPlaceholder,
  formatSpoonEquivalentHint,
  getRetroactiveDateDefaults,
  parseGramsFromFirstTryAmount,
} from '../utils/solid-food-format'
import styles from '../index.module.scss'
import { FoodAvatar } from './FoodAvatar'

const REACTION_OPTIONS: Array<{
  key: SolidFoodReaction
  icon: string
  label: string
}> = [
  { key: 'none', icon: '🙂', label: '无异常' },
  { key: 'refuse', icon: '😐', label: '拒食' },
  { key: 'rash', icon: '😟', label: '皮疹' },
  { key: 'diarrhea', icon: '🌀', label: '腹泻' },
]

export interface LogTrialSheetProps {
  food: FoodItemView | null
  open: boolean
  submitting: boolean
  onClose: () => void
  onSubmit: (payload: {
    eatenAt: string
    reaction: SolidFoodReaction
    grams?: number
    note?: string
  }) => Promise<void>
}

export function LogTrialSheet({
  food,
  open,
  submitting,
  onClose,
  onSubmit,
}: LogTrialSheetProps) {
  const bounds = useMemo(() => getRetroactiveDateDefaults(), [])
  const gramPlaceholder = useMemo(
    () => formatGramInputPlaceholder(food?.firstTryAmount),
    [food?.firstTryAmount],
  )
  const spoonHint = useMemo(
    () => formatSpoonEquivalentHint(food?.firstTryAmount),
    [food?.firstTryAmount],
  )
  const [date, setDate] = useState(bounds.defaultDate)
  const [time, setTime] = useState(bounds.defaultTime)
  const [reaction, setReaction] = useState<SolidFoodReaction>('none')
  const [grams, setGrams] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open || !food) {
      return
    }
    setDate(bounds.defaultDate)
    setTime(bounds.defaultTime)
    setReaction('none')
    setGrams(parseGramsFromFirstTryAmount(food.firstTryAmount))
    setNote('')
  }, [bounds.defaultDate, bounds.defaultTime, food, open])

  if (!open || !food) {
    return null
  }

  async function handleSubmit(): Promise<void> {
    if (submitting) {
      return
    }
    const gramsValue = grams.trim() ? Number(grams) : undefined
    if (grams.trim() && (!Number.isFinite(gramsValue) || (gramsValue ?? 0) <= 0)) {
      return
    }
    await onSubmit({
      eatenAt: combineDateTimeToIso(date, time),
      reaction,
      grams: gramsValue,
      note: note.trim() || undefined,
    })
  }

  return (
    <View className={`${styles.drawerMask} ${styles.logTrialMask}`} catchMove onClick={onClose}>
      <View
        className={`${styles.drawer} ${styles.logTrialDrawer}`}
        catchMove
        onClick={(event) => event.stopPropagation()}
      >
        <View className={styles.drawerHandle} />
        <View className={styles.drawerHeader}>
          <View>
            <Text className={styles.drawerTitle}>补录已尝试</Text>
            <Text className={styles.drawerSub}>可补记最近 30 天内吃过的食物</Text>
          </View>
          <View className={styles.drawerClose} onClick={onClose}>
            <Text>×</Text>
          </View>
        </View>

        <ScrollView scrollY className={styles.logTrialScroll} enhanced showScrollbar={false}>
          <View className={styles.logTrialFoodRow}>
            <FoodAvatar
              name={food.name}
              category={food.category}
              imageUrl={food.imageUrl}
              size='md'
            />
            <Text className={styles.logTrialFoodName}>{food.name}</Text>
          </View>

          <View className={styles.logTrialFieldRow}>
            <View className={styles.logTrialField}>
              <Text className={styles.logTrialLabel}>进食日期</Text>
              <Picker
                mode='date'
                value={date}
                start={bounds.minDate}
                end={bounds.maxDate}
                onChange={(event: GrowthPickerEvent) => setDate(String(event.detail.value))}
              >
                <Text className={styles.logTrialPickerValue}>{date}</Text>
              </Picker>
            </View>
            <View className={styles.logTrialField}>
              <Text className={styles.logTrialLabel}>时间</Text>
              <Picker
                mode='time'
                value={time}
                onChange={(event: GrowthPickerEvent) => setTime(String(event.detail.value))}
              >
                <Text className={styles.logTrialPickerValue}>{time}</Text>
              </Picker>
            </View>
          </View>

          <View className={styles.logTrialField}>
            <Text className={styles.logTrialLabel}>份量（克，选填）</Text>
            <Input
              className={styles.logTrialInput}
              type='number'
              value={grams}
              placeholder={gramPlaceholder}
              onInput={(event) => setGrams(event.detail.value)}
            />
            {spoonHint ? (
              <Text className={styles.logTrialFieldHint}>{spoonHint}</Text>
            ) : null}
          </View>

          <Text className={styles.logTrialLabel}>宝宝反应</Text>
          <View className={styles.reactionGrid}>
            {REACTION_OPTIONS.map((item) => (
              <View
                key={item.key}
                className={`${styles.reactionCard} ${
                  reaction === item.key ? styles.reactionActive : ''
                }`}
                onClick={() => setReaction(item.key)}
              >
                <Text className={styles.reactionIcon}>{item.icon}</Text>
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>

          <Textarea
            className={styles.logTrialTextarea}
            value={note}
            maxlength={200}
            placeholder='备注选填，如：昨天忘记记录，宝宝接受度不错'
            onInput={(event) => setNote(event.detail.value)}
          />
        </ScrollView>

        <View className={styles.logTrialFooter}>
          <View className={styles.logTrialCancelBtn} onClick={onClose}>
            <Text>取消</Text>
          </View>
          <View
            className={`${styles.logTrialSubmitBtn} ${submitting ? styles.logTrialSubmitDisabled : ''}`}
            onClick={() => void handleSubmit()}
          >
            <Text>{submitting ? '保存中…' : '保存补录'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
