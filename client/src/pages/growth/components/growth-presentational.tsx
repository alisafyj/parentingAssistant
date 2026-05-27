/**
 * 成长页通用展示组件（无业务请求，仅渲染）
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import type { ReactNode } from 'react'
import { MediaImage } from '../../../components/base/MediaImage'
import styles from '../index.module.scss'

export interface StatItemProps {
  icon: string
  label: string
  value: string
  sub?: string
  color: string
}

export function StatItem({ icon, label, value, sub, color }: StatItemProps) {
  return (
    <View className={styles.statItem}>
      <View className={styles.iconCircle}>
        <MediaImage className={styles.iconCircleImg} src={icon} mode='aspectFill' />
      </View>
      <Text className={styles.statLabel}>{label}</Text>
      <Text className={styles.statValue} style={{ color }}>
        {value}
        {sub ? <Text className={styles.statSub}> {sub}</Text> : null}
      </Text>
    </View>
  )
}

export interface GrowthStatProps {
  icon: string
  label: string
  value: number | null
  unit: string
  tone: 'green' | 'blue' | 'purple'
  percentile?: number | null
}

export function GrowthStat({
  icon,
  label,
  value,
  unit,
  tone,
  percentile,
}: GrowthStatProps) {
  return (
    <View className={`${styles.growthStat} ${styles[`growthStat${tone}`]}`}>
      <MediaImage src={icon} mode='aspectFit' />
      <View>
        <Text className={styles.growthStatLabel}>{label}</Text>
        <Text className={styles.growthStatValue}>
          {value ?? '--'}
          <Text>{unit}</Text>
        </Text>
        <Text className={styles.growthStatSub}>
          {percentile !== null && percentile !== undefined
            ? `WHO ${Math.round(percentile)} 百分位`
            : '最新测量'}
        </Text>
      </View>
    </View>
  )
}

export interface TimelineRowProps {
  time: string
  icon: string
  title: string
  value: string
  photoUrl?: string | null
}

export function TimelineRow({ time, icon, title, value, photoUrl }: TimelineRowProps) {
  function handlePreviewPhoto(): void {
    if (!photoUrl) {
      return
    }
    void Taro.previewImage({ urls: [photoUrl], current: photoUrl })
  }

  return (
    <View className={styles.timelineRow}>
      <Text className={styles.timelineTime}>{time}</Text>
      <View className={styles.timelineIconClip}>
        <MediaImage className={styles.iconCircleImg} src={icon} mode='aspectFill' />
      </View>
      <Text className={styles.timelineTitle}>{title}</Text>
      {photoUrl ? (
        <MediaImage
          className={styles.timelinePhotoThumb}
          src={photoUrl}
          mode='aspectFill'
          onClick={handlePreviewPhoto}
        />
      ) : (
        <Text className={styles.timelineValue}>{value}</Text>
      )}
      <Text className={styles.rowArrow}>›</Text>
    </View>
  )
}

export interface RecordSectionProps {
  title: string
  children: ReactNode
}

export function RecordSection({ title, children }: RecordSectionProps) {
  return (
    <View className={styles.recordSection}>
      <View className={styles.recordTitle}>
        <Text className={styles.recordBar} />
        <Text>{title}</Text>
        <Text className={styles.recordFold}>⌃</Text>
      </View>
      <View className={styles.timeline}>{children}</View>
    </View>
  )
}

export function EmptyLine({ text }: { text: string }) {
  return (
    <View className={styles.emptyLine}>
      <Text>{text}</Text>
    </View>
  )
}
