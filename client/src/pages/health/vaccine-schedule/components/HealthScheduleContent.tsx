/**
 * 接种与儿保进度表主体（可嵌入成长 Tab 或独立页）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback } from 'react'
import type { HealthScheduleItemView } from '../../../../api/health-schedule'
import { useHealthSchedulePage } from '../hooks/use-health-schedule-page'
import { ScheduleDetailSheet } from './ScheduleDetailSheet'
import { ScheduleFilters } from './ScheduleFilters'
import { ScheduleHero } from './ScheduleHero'
import { ScheduleItemCard } from './ScheduleItemCard'
import styles from './HealthScheduleContent.module.scss'

export interface HealthScheduleContentProps {
  babyId?: string
  highlightItemId?: string
  showHint?: boolean
  /** 嵌入成长 Tab 时由外层 ScrollView 滚动，避免嵌套滚动导致首屏只显示少量条目 */
  embedded?: boolean
  /** 嵌入模式下打开独立全屏页 */
  onOpenFullScreen?: () => void
}

export function HealthScheduleContent({
  babyId,
  highlightItemId,
  showHint = true,
  embedded = false,
  onOpenFullScreen,
}: HealthScheduleContentProps) {
  const page = useHealthSchedulePage({ babyId, highlightItemId })

  const handleNextClick = () => {
    if (page.summary?.nextItem) {
      page.setActiveItem(page.summary.nextItem)
    }
  }

  const openManagePlan = useCallback(() => {
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/health/vaccine-schedule/settings/index?babyId=${babyId}`,
    })
  }, [babyId])

  const openAddRecord = useCallback(() => {
    if (!babyId) {
      return
    }
    void Taro.navigateTo({
      url: `/pages/health/vaccine-schedule/add/index?babyId=${babyId}`,
    })
  }, [babyId])

  if (!babyId) {
    return (
      <View className={styles.empty}>
        <Text>请先创建宝宝档案，系统会根据出生日期生成计划。</Text>
      </View>
    )
  }

  if (page.loading) {
    return (
      <View className={styles.empty}>
        <Text>正在加载接种计划…</Text>
      </View>
    )
  }

  if (page.loadError) {
    return (
      <View className={styles.empty}>
        <Text>{page.loadError}</Text>
        <Text className={styles.retry} onClick={() => void page.reload()}>
          点击重试
        </Text>
      </View>
    )
  }

  if (page.items.length === 0) {
    return (
      <View className={styles.empty}>
        <Text>登记宝宝出生日期后，将自动生成接种与儿保计划。</Text>
      </View>
    )
  }

  const listBody = (
    <>
      {showHint ? (
        <Text className={styles.hint}>
          日程依据国家免疫规划（2021版）与0-6岁儿童健康管理规范整理，二类疫苗为常见门诊程序，仅供参考。
        </Text>
      ) : null}

      <ScheduleHero summary={page.summary} onNextClick={handleNextClick} />

      {embedded && onOpenFullScreen ? (
        <View className={styles.fullScreenEntry} onClick={onOpenFullScreen}>
          <View className={styles.fullScreenEntryMain}>
            <Text className={styles.fullScreenEntryTitle}>全屏查看健康日程</Text>
            <Text className={styles.fullScreenEntrySub}>独立页面 · 完整筛选与详情</Text>
          </View>
          <Text className={styles.fullScreenEntryArrow}>›</Text>
        </View>
      ) : null}

      <ScheduleFilters
        scopeTab={page.scopeTab}
        statusFilter={page.statusFilter}
        onScopeChange={page.setScopeTab}
        onStatusChange={page.setStatusFilter}
      />

      {page.monthGroups.length === 0 ? (
        <View className={styles.emptyFilter}>
          <Text>当前筛选下暂无条目</Text>
        </View>
      ) : (
        <View className={styles.timelinePanel}>
          <View className={styles.timelineHeader}>
            <Text className={styles.timelineTitle}>日程清单</Text>
            <Text className={styles.timelineCount}>{page.filteredItems.length} 项</Text>
          </View>
          {page.monthGroups.map((group) => (
            <View key={group.monthKey} className={styles.monthBlock}>
              <Text className={styles.monthTitle}>{group.monthLabel}</Text>
              {group.items.map((item: HealthScheduleItemView) => (
                <ScheduleItemCard
                  key={item.id}
                  item={item}
                  highlighted={item.id === highlightItemId}
                  onClick={() => page.setActiveItem(item)}
                />
              ))}
            </View>
          ))}
        </View>
      )}

      <View className={styles.actionRow}>
        <Text className={styles.actionBtn} onClick={openManagePlan}>
          管理接种计划
        </Text>
        <Text className={styles.actionBtnPrimary} onClick={openAddRecord}>
          添加记录
        </Text>
      </View>

      <Text className={styles.disclaimer}>
        本工具仅提供健康科普信息与日程记录辅助，不构成医疗建议或诊断，请以接种门诊与医生告知为准。
      </Text>
    </>
  )

  return (
    <View className={embedded ? styles.wrapEmbedded : styles.wrap}>
      {embedded ? (
        <View className={styles.embeddedBody}>{listBody}</View>
      ) : (
        <ScrollView
          className={styles.scroll}
          scrollY
          enhanced
          showScrollbar={false}
          scrollIntoView={page.scrollIntoView}
          scrollWithAnimation
        >
          {listBody}
        </ScrollView>
      )}

      {page.activeItem ? (
        <ScheduleDetailSheet
          item={page.activeItem}
          onClose={() => page.setActiveItem(null)}
          onComplete={(item) => void page.markCompleted(item)}
          onSkip={(item, reason) => void page.markSkipped(item, reason)}
          onPostpone={(item, date) => void page.postponeItem(item, date)}
        />
      ) : null}
    </View>
  )
}
