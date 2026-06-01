/**
 * 创建宝宝 Step1：小名、生日/预产期、性别
 */
import { Input, Text, View } from '@tarojs/components'
import { MediaImage } from '../../../../components/base/MediaImage'
import type { BabyGender, BabyProfileMode } from '../../../../api/baby'
import { MAX_BABY_COUNT } from '../../../../constants/baby'
import { GENDER_OPTIONS, WEEKDAYS } from '../constants'
import type { CalendarCell } from '../types'
import styles from '../index.module.scss'
import { getMonthLabel, monthsBetween } from '../utils/calendar'

export interface CreateStepOneProps {
  babyNames: string[]
  mode: BabyProfileMode
  gender: BabyGender
  selectedYmd: string
  isFutureSelected: boolean
  canGoNext: boolean
  submitting: boolean
  cells: CalendarCell[]
  calendarMonth: Date
  onUpdateName: (index: number, value: string) => void
  onAddBaby: () => void
  onModeChange: (mode: BabyProfileMode) => void
  onSelectDate: (cell: CalendarCell) => void
  onCalendarMonthChange: (month: Date) => void
  onGenderChange: (gender: BabyGender) => void
  onNext: () => void
}

export function CreateStepOne({
  babyNames,
  mode,
  gender,
  selectedYmd,
  isFutureSelected,
  canGoNext,
  submitting,
  cells,
  calendarMonth,
  onUpdateName,
  onAddBaby,
  onModeChange,
  onSelectDate,
  onCalendarMonthChange,
  onGenderChange,
  onNext,
}: CreateStepOneProps) {
  const isDue = mode === 'due'
  return (
    <>
      <View className={styles.card}>
        <Text className={styles.sectionTitle}>
          {isDue ? '宝宝小名（选填）' : '宝宝小名'}
        </Text>
        {babyNames.map((name, index) => (
          <Input
            key={`baby-name-${index}`}
            className={styles.nameInput}
            value={name}
            maxlength={32}
            placeholder={
              index === 0
                ? isDue
                  ? '还没起名？可跳过，出生后再设置'
                  : '比如「小汤圆」'
                : `第 ${index + 1} 个宝宝小名`
            }
            placeholderClass={styles.inputPlaceholder}
            onInput={(e) => onUpdateName(index, e.detail.value)}
          />
        ))}
      </View>

      <View className={styles.card}>
        <Text className={styles.sectionTitle}>{isDue ? '预产期' : '宝宝生日'}</Text>
        <View className={styles.segment}>
          <View
            className={mode === 'born' ? styles.segmentActive : styles.segmentItem}
            onClick={() => onModeChange('born')}
          >
            <Text>已出生</Text>
          </View>
          <View
            className={mode === 'due' ? styles.segmentActive : styles.segmentItem}
            onClick={() => onModeChange('due')}
          >
            <Text>预产期</Text>
          </View>
        </View>

        <View className={styles.calendar}>
          <View className={styles.calendarHeader}>
            <Text
              className={styles.monthArrow}
              onClick={() => onCalendarMonthChange(monthsBetween(calendarMonth, -1))}
            >
              ‹
            </Text>
            <Text className={styles.monthTitle}>{getMonthLabel(calendarMonth)}</Text>
            <Text
              className={styles.monthArrow}
              onClick={() => onCalendarMonthChange(monthsBetween(calendarMonth, 1))}
            >
              ›
            </Text>
          </View>
          <View className={styles.weekRow}>
            {WEEKDAYS.map((day) => (
              <Text key={day} className={styles.weekText}>
                {day}
              </Text>
            ))}
          </View>
          <View className={styles.dateGrid}>
            {cells.map((cell) => {
              const selected = cell.ymd === selectedYmd
              return (
                <View
                  key={cell.key}
                  className={styles.dateCell}
                  onClick={() => void onSelectDate(cell)}
                >
                  <Text
                    className={[
                      styles.dateText,
                      !cell.inCurrentMonth ? styles.dateTextMuted : '',
                      selected ? styles.dateTextSelected : '',
                    ].join(' ')}
                  >
                    {cell.day}
                  </Text>
                </View>
              )
            })}
          </View>
        </View>

        {!isDue && isFutureSelected ? (
          <View className={styles.tipBar}>
            <Text className={styles.tipIcon}>♧</Text>
            <Text className={styles.tipText}>
              宝宝今天出生了吗？如果尚未出生，建议切换到「预产期」模式哦～
            </Text>
            <Text className={styles.tipLink} onClick={() => onModeChange('due')}>
              [ 切换预产期模式 ]
            </Text>
          </View>
        ) : null}
      </View>

      <View className={styles.genderBlock}>
        <Text className={styles.sectionTitle}>宝宝性别</Text>
        <View className={styles.genderList}>
          {GENDER_OPTIONS.map((item) => (
            <View
              key={item.value}
              className={gender === item.value ? styles.genderCardActive : styles.genderCard}
              onClick={() => onGenderChange(item.value)}
            >
              <MediaImage className={styles.genderIcon} src={item.icon} mode='aspectFit' />
              <Text>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {babyNames.length < MAX_BABY_COUNT ? (
        <View className={styles.addBaby} onClick={onAddBaby}>
          <Text className={styles.addBabyPlus}>＋</Text>
          <Text>添加另一个宝宝（双胞胎 / 多胞胎）</Text>
        </View>
      ) : null}

      <View
        className={
          canGoNext && !submitting
            ? styles.primaryButton
            : styles.primaryButtonDisabled
        }
        onClick={() => {
          if (!submitting) {
            onNext()
          }
        }}
      >
        <Text>
          {isDue ? (submitting ? '创建中…' : '开始孕期陪伴') : '下一步'}
        </Text>
      </View>
    </>
  )
}
