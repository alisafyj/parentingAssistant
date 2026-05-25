/**
 * 成长周报详情页。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  formatReportPeriod,
  getReportDetail,
  type ReportDetailView,
} from '../../../../api/report'
import { useAppContext } from '../../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../../utils/font-scale'
import styles from './index.module.scss'

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h <= 0) {
    return `${m} 分钟`
  }
  return `${h} 小时 ${m} 分钟`
}

export default function ReportDetailPage() {
  const { fontScale } = useAppContext()
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const params = Taro.getCurrentInstance().router?.params
  const babyId = params?.babyId ?? ''
  const reportId = params?.reportId ?? ''
  const [report, setReport] = useState<ReportDetailView | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!babyId || !reportId) {
        setLoading(false)
        return
      }
      try {
        const data = await getReportDetail(babyId, reportId)
        setReport(data)
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [babyId, reportId])

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const snapshot = report?.snapshot

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.back} onClick={handleBack}>
          ‹
        </Text>
        <Text className={styles.title}>成长周报</Text>
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        {loading ? (
          <View className={styles.empty}>
            <Text>加载中…</Text>
          </View>
        ) : !report || !snapshot ? (
          <View className={styles.empty}>
            <Text>暂无报告数据</Text>
          </View>
        ) : (
          <View className={styles.wrap}>
            <View className={styles.hero}>
              <Text className={styles.heroTitle}>{report.title}</Text>
              <Text className={styles.heroDate}>
                {formatReportPeriod(report.periodStart, report.periodEnd)}
              </Text>
              <Text className={styles.heroSummary}>{report.summary}</Text>
            </View>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>喂养</Text>
              <Text className={styles.metric}>记录 {snapshot.feeding.totalCount} 次</Text>
              <Text className={styles.metric}>总奶量约 {snapshot.feeding.totalAmountMl} ml</Text>
              <Text className={styles.metric}>
                亲喂 {snapshot.feeding.breastCount} · 配方 {snapshot.feeding.formulaCount} · 辅食{' '}
                {snapshot.feeding.solidCount}
              </Text>
            </View>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>睡眠</Text>
              <Text className={styles.metric}>总睡眠 {formatMinutes(snapshot.sleep.totalMinutes)}</Text>
              <Text className={styles.metric}>记录 {snapshot.sleep.recordCount} 次 · 小睡 {snapshot.sleep.napCount} 次</Text>
            </View>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>生长</Text>
              <Text className={styles.metric}>测量 {snapshot.growth.recordCount} 次</Text>
              {snapshot.growth.latestWeightKg ? (
                <Text className={styles.metric}>最新体重 {snapshot.growth.latestWeightKg} kg</Text>
              ) : null}
              {snapshot.growth.latestHeightCm ? (
                <Text className={styles.metric}>最新身高 {snapshot.growth.latestHeightCm} cm</Text>
              ) : null}
            </View>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>里程碑</Text>
              {snapshot.milestones.length === 0 ? (
                <Text className={styles.metric}>本周暂无新达成</Text>
              ) : (
                snapshot.milestones.map((item) => (
                  <Text key={`${item.code}-${item.achievedDate}`} className={styles.metric}>
                    {item.title} · {item.achievedDate}
                  </Text>
                ))
              )}
            </View>

            <View className={styles.section}>
              <Text className={styles.sectionTitle}>早教互动</Text>
              <Text className={styles.metric}>互动 {snapshot.earlyEducation.interactionCount} 次</Text>
            </View>

            <Text className={styles.disclaimer}>
              本工具仅提供健康科普信息，不构成医疗建议或诊断。
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  )
}
