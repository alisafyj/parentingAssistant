/**
 * 成长页 - 喂养 Tab 内容
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../components/base/MediaImage'
import type { GrowthDashboard } from '../../../api/growth'
import { GROWTH_ASSETS } from '../constants'
import { resolveFeedingIcon } from '../utils/icon'
import styles from '../index.module.scss'
import { EmptyLine, RecordSection, StatItem, TimelineRow } from './growth-presentational'

export interface FeedingTabProps {
  summary: GrowthDashboard['feeding']
  solidFoodEligible: boolean
  onRecordFeeding: () => void
  onBackfillFeeding: () => void
  onOpenSolidFood: () => void
}

export function FeedingTab({
  summary,
  solidFoodEligible,
  onRecordFeeding,
  onBackfillFeeding,
  onOpenSolidFood,
}: FeedingTabProps) {
  const bottleBreastMl = summary.bottleBreastAmountMl ?? 0

  return (
    <View className={styles.tabContent}>
      <View className={styles.feedingActionRow}>
        <View className={styles.primaryActionFeeding} onClick={onRecordFeeding}>
          <MediaImage
            className={`${styles.primaryIcon} ${styles.iconGlyph}`}
            src={GROWTH_ASSETS.feedingRecord}
            mode='aspectFit'
          />
          <Text>记录本次喂养</Text>
        </View>
        <View className={styles.feedingHistoryAction} onClick={onBackfillFeeding}>
          <View className={styles.feedingHistoryIconClip}>
            <MediaImage
              className={styles.iconCircleImg}
              src={GROWTH_ASSETS.feedingRecord}
              mode='aspectFill'
            />
          </View>
          <Text>补录历史</Text>
          <Text>›</Text>
        </View>
      </View>

      <View className={styles.summaryCard}>
        <View className={styles.cardHeader}>
          <View className={`${styles.iconCircle} ${styles.iconCircleSm}`}>
            <MediaImage
              className={styles.iconCircleImg}
              src={GROWTH_ASSETS.feedingRecord}
              mode='aspectFill'
            />
          </View>
          <Text>今日已喂 </Text>
          <Text className={styles.emphasis}>{summary.totalCount}</Text>
          <Text> 次</Text>
        </View>
        <View className={styles.statGrid}>
          <StatItem
            icon={GROWTH_ASSETS.totalMilk}
            label='总奶量'
            value={`${summary.totalAmountMl || '--'}ml`}
            color='#f45f6f'
          />
          <StatItem
            icon={GROWTH_ASSETS.breastfeeding}
            label='亲喂'
            value={`${summary.breastCount} 次`}
            color='#f06f7e'
          />
          <StatItem
            icon={GROWTH_ASSETS.formula}
            label='配方奶'
            value={`${summary.formulaCount} 次`}
            color='#4f94d8'
          />
        </View>
        {bottleBreastMl > 0 ? (
          <View className={styles.solidLine}>
            <View className={styles.iconSolidClip}>
              <MediaImage
                className={styles.iconCircleImg}
                src={GROWTH_ASSETS.breastfeeding}
                mode='aspectFill'
              />
            </View>
            <Text>瓶喂母乳：{bottleBreastMl} ml</Text>
          </View>
        ) : null}
        {summary.solidSummary ? (
          <View className={styles.solidLine}>
            <View className={styles.iconSolidClip}>
              <MediaImage className={styles.iconCircleImg} src={GROWTH_ASSETS.solid} mode='aspectFill' />
            </View>
            <Text>辅食：{summary.solidSummary}</Text>
          </View>
        ) : null}
      </View>

      {solidFoodEligible ? (
        <View className={styles.entryCard} onClick={onOpenSolidFood}>
          <View className={styles.entryIconClip}>
            <MediaImage className={styles.iconCircleImg} src={GROWTH_ASSETS.solid} mode='aspectFill' />
          </View>
          <View className={styles.entryText}>
            <Text className={styles.entryTitle}>本周辅食计划</Text>
            <Text className={styles.entrySub}>按月龄生成排敏计划，已吃后同步到喂养记录</Text>
          </View>
          <Text className={styles.entryArrow}>›</Text>
        </View>
      ) : (
        <View className={styles.entryCardLocked}>
          <View className={styles.entryIconClip}>
            <MediaImage className={styles.iconCircleImg} src={GROWTH_ASSETS.solid} mode='aspectFill' />
          </View>
          <View className={styles.entryText}>
            <Text className={styles.entryCardLockedTitle}>辅食计划</Text>
            <Text className={styles.entryCardLockedSub}>
              宝宝满 4 个月后可开启排敏计划，届时将按月龄生成本周安排
            </Text>
          </View>
        </View>
      )}

      <RecordSection title='今天'>
        {summary.records.length ? (
          summary.records.map((record) => (
            <TimelineRow
              key={record.id}
              time={record.displayTime}
              icon={resolveFeedingIcon(record.type)}
              title={record.displayText.replace(/\s?\d+ml$/, '')}
              value={record.amount ? `${record.amount}ml` : ''}
              photoUrl={record.type === 'solid' ? record.photoUrl : null}
            />
          ))
        ) : (
          <EmptyLine text='今天还没有喂养记录' />
        )}
      </RecordSection>
    </View>
  )
}
