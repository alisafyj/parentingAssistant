/**
 * 预产期成长主面板：孕周参考体重、B 超估重与百分位、历史入口
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import {
  listPrenatalUltrasoundRecords,
  type PrenatalGrowthDashboard,
  type PrenatalUltrasoundRecord,
} from '../../../../api/growth'
import { PercentileBar } from '../PercentileBar'
import styles from './index.module.scss'

export interface PrenatalFetalGrowthPanelProps {
  babyId: string
  growth: PrenatalGrowthDashboard
}

function formatEfw(grams: number | null): string {
  if (grams == null) {
    return '—'
  }
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`
  }
  return `${grams} g`
}

function formatMetric(
  mm: number | null,
  percentile: number | null,
): string {
  if (mm == null) {
    return '—'
  }
  const p =
    percentile != null ? ` · P${percentile}` : ''
  return `${mm} mm${p}`
}

export function PrenatalFetalGrowthPanel({
  babyId,
  growth,
}: PrenatalFetalGrowthPanelProps) {
  const [records, setRecords] = useState<PrenatalUltrasoundRecord[]>([])

  const loadRecords = useCallback(async () => {
    try {
      const list = await listPrenatalUltrasoundRecords(babyId)
      setRecords(list)
    } catch {
      setRecords([])
    }
  }, [babyId])

  useEffect(() => {
    void loadRecords()
  }, [loadRecords, growth.recordCount, growth.latestRecord?.id])

  const latest = growth.latestRecord
  const ref = growth.referenceWeight

  const handleAdd = () => {
    void Taro.navigateTo({
      url: `/pages/growth/prenatal-ultrasound-edit/index?babyId=${babyId}&pregnancyWeek=${growth.pregnancyWeek}&pregnancyDay=${growth.pregnancyDay}`,
    })
  }

  const handleDetail = (recordId: string) => {
    void Taro.navigateTo({
      url: `/pages/growth/prenatal-ultrasound-detail/index?babyId=${babyId}&recordId=${recordId}`,
    })
  }

  const handleTrend = () => {
    void Taro.navigateTo({
      url: `/pages/growth/prenatal-ultrasound-trend/index?babyId=${babyId}`,
    })
  }

  const handleBirth = () => {
    void Taro.navigateTo({
      url: `/pages/prenatal/birth-transition/index?babyId=${babyId}`,
    })
  }

  return (
    <View className={styles.wrap}>
      {ref ? (
        <View className={styles.refCard}>
          <Text className={styles.refTitle}>
            孕 {growth.pregnancyWeek} 周参考体重
          </Text>
          <Text className={styles.refSub}>
            同孕周常见区间（P10–P90），仅供参考
          </Text>
          <Text className={styles.refRange}>
            {ref.p10Grams} – {ref.p90Grams} g
          </Text>
          <Text className={styles.refMid}>中位约 {ref.p50Grams} g</Text>
        </View>
      ) : null}

      {latest ? (
        <View className={styles.latestCard}>
          <View className={styles.rowBetween}>
            <Text className={styles.cardTitle}>最近一次 B 超估重</Text>
            <Text
              className={styles.link}
              onClick={() => handleDetail(latest.id)}
            >
              查看详情 ›
            </Text>
          </View>
          <Text className={styles.efwMain}>{formatEfw(latest.efwGrams)}</Text>
          <Text className={styles.examMeta}>
            {latest.examDate} · 孕 {latest.pregnancyWeek} 周+
            {latest.pregnancyDay} 天
          </Text>
          {latest.efwPercentile != null ? (
            <PercentileBar
              percentile={latest.efwPercentile}
              label="估算体重"
            />
          ) : (
            <Text className={styles.examMeta}>
              当前参数不足以估算体重，已记录径线百分位
            </Text>
          )}
          <View className={styles.metricsGrid}>
            <View className={styles.metricChip}>
              <Text className={styles.metricLabel}>双顶径 BPD</Text>
              <Text className={styles.metricValue}>
                {formatMetric(latest.bpdMm, latest.bpdPercentile)}
              </Text>
            </View>
            <View className={styles.metricChip}>
              <Text className={styles.metricLabel}>腹围 AC</Text>
              <Text className={styles.metricValue}>
                {formatMetric(latest.acMm, latest.acPercentile)}
              </Text>
            </View>
            <View className={styles.metricChip}>
              <Text className={styles.metricLabel}>股骨长 FL</Text>
              <Text className={styles.metricValue}>
                {formatMetric(latest.flMm, latest.flPercentile)}
              </Text>
            </View>
            <View className={styles.metricChip}>
              <Text className={styles.metricLabel}>头围 HC</Text>
              <Text className={styles.metricValue}>
                {formatMetric(latest.hcMm, latest.hcPercentile)}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      <View className={styles.primaryBtn} onClick={handleAdd}>
        <Text className={styles.primaryBtnText}>+ 添加 B 超记录</Text>
      </View>

      {growth.recordCount >= 2 ? (
        <View className={styles.secondaryRow}>
          <View className={styles.secondaryBtn} onClick={handleTrend}>
            <Text className={styles.secondaryBtnText}>生长趋势</Text>
          </View>
        </View>
      ) : null}

      {records.length > 0 ? (
        <View className={styles.historyCard}>
          <Text className={styles.cardTitle}>历史记录</Text>
          {records.slice(0, 5).map((item) => (
            <View
              key={item.id}
              className={styles.historyItem}
              onClick={() => handleDetail(item.id)}
            >
              <View className={styles.rowBetween}>
                <Text className={styles.examMeta}>{item.examDate}</Text>
                <Text className={styles.link}>详情 ›</Text>
              </View>
              <Text className={styles.historyEfw}>
                {formatEfw(item.efwGrams)}
                {item.efwPercentile != null
                  ? ` · P${item.efwPercentile}`
                  : ''}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View className={styles.disclaimer}>
        <Text>
          胎儿体重为 B 超径线估算值，临床误差常见于 ±10%～15%，不能替代医院超声报告与医生判断。
        </Text>
        <Text>参考来源：{growth.standardsSource}</Text>
        <Text>本工具仅提供健康科普信息，不构成医疗建议或诊断。</Text>
      </View>

      <View className={styles.footer}>
        <Text className={styles.footerTitle}>出生后开启成长记录</Text>
        <Text className={styles.footerText}>
          填写出生日期后，可记录喂养、睡眠与身高体重曲线。
        </Text>
        <View className={styles.footerButton} onClick={handleBirth}>
          <Text>去填写出生日期</Text>
        </View>
      </View>
    </View>
  )
}
