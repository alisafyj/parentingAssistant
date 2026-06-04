/**
 * 孕期 B 超记录详情：百分位解读与删除
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import {
  deletePrenatalUltrasoundRecord,
  getPrenatalUltrasoundRecord,
  type PrenatalUltrasoundRecord,
} from '../../../api/growth'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { PercentileBar } from '../components/PercentileBar'
import styles from './index.module.scss'

function buildInterpretation(percentile: number | null): string {
  if (percentile == null) {
    return '本次未估算体重百分位。如有顾虑，请结合超声报告与产检医生沟通。'
  }
  if (percentile >= 10 && percentile <= 90) {
    return '相对同孕周参考，处于常见区间内。超声测量存在个体差异，仅供参考。'
  }
  if (percentile < 10) {
    return '相对同孕周参考偏低。测量误差、胎位等因素影响较大，如有顾虑请与产检医生沟通。'
  }
  return '相对同孕周参考偏高。如有顾虑请与产检医生沟通，本工具不做医学判断。'
}

function formatMetric(
  label: string,
  mm: number | null,
  percentile: number | null,
): { label: string; value: string } {
  const base = mm != null ? `${mm} mm` : '—'
  const p = percentile != null ? ` · P${percentile}` : ''
  return { label, value: `${base}${p}` }
}

export default function PrenatalUltrasoundDetailPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()
  const babyId = router.params.babyId ?? ''
  const recordId = router.params.recordId ?? ''
  const [record, setRecord] = useState<PrenatalUltrasoundRecord | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!babyId || !recordId) {
      setLoadError('缺少 B 超记录参数，请返回后重试')
      return
    }
    try {
      setLoadError(null)
      const data = await getPrenatalUltrasoundRecord(babyId, recordId)
      setRecord(data)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : '加载失败')
      void Taro.showToast({
        title: error instanceof Error ? error.message : '加载失败',
        icon: 'none',
      })
    }
  }, [babyId, recordId])

  useEffect(() => {
    void load()
  }, [load])

  const handleEdit = () => {
    void Taro.navigateTo({
      url: `/pages/growth/prenatal-ultrasound-edit/index?babyId=${babyId}&recordId=${recordId}&pregnancyWeek=${record?.pregnancyWeek ?? 28}&pregnancyDay=${record?.pregnancyDay ?? 0}`,
    })
  }

  const handleDelete = () => {
    void Taro.showModal({
      title: '删除这条记录？',
      content: '删除后无法恢复',
      success: async (res) => {
        if (!res.confirm) {
          return
        }
        try {
          await deletePrenatalUltrasoundRecord(babyId, recordId)
          void Taro.showToast({ title: '已删除', icon: 'success' })
          setTimeout(() => void Taro.navigateBack(), 400)
        } catch (error) {
          void Taro.showToast({
            title: error instanceof Error ? error.message : '删除失败',
            icon: 'none',
          })
        }
      },
    })
  }

  if (loadError) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.loadingWrap}>
          <Text>{loadError}</Text>
          <Text className={styles.backText} onClick={() => void Taro.navigateBack()}>
            ‹ 返回
          </Text>
        </View>
      </View>
    )
  }

  if (!record) {
    return (
      <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
        <View className={styles.loadingWrap}>
          <Text>加载中…</Text>
        </View>
      </View>
    )
  }

  const metrics = [
    formatMetric('双顶径 BPD', record.bpdMm, record.bpdPercentile),
    formatMetric('腹围 AC', record.acMm, record.acPercentile),
    formatMetric('股骨长 FL', record.flMm, record.flPercentile),
    formatMetric('头围 HC', record.hcMm, record.hcPercentile),
  ]

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.scrollInner}>
          <View className={styles.header}>
            <View className={styles.backRow}>
              <Text
                className={styles.backText}
                onClick={() => void Taro.navigateBack()}
              >
                ‹ 返回
              </Text>
            </View>
            <Text className={styles.title}>B 超详情</Text>
          </View>

          <View className={styles.heroCard}>
            <Text className={styles.efw}>
              {record.efwGrams != null ? `${record.efwGrams} g` : '未估算体重'}
            </Text>
            <Text className={styles.meta}>
              {record.examDate} · 孕 {record.pregnancyWeek} 周 +
              {record.pregnancyDay} 天
            </Text>
            {record.efwPercentile != null ? (
              <PercentileBar
                percentile={record.efwPercentile}
                label="估算体重"
              />
            ) : null}
            <Text className={styles.interpret}>
              {buildInterpretation(record.efwPercentile)}
            </Text>
            <Text className={styles.meta}>公式：{record.formulaLabel}</Text>
          </View>

          <View className={styles.section}>
            <View className={styles.sectionHead}>
              <View className={styles.sectionDot} />
              <Text className={styles.sectionTitle}>测量数据</Text>
            </View>
            <View className={styles.card}>
              {metrics.map((item) => (
                <View key={item.label} className={styles.lineRow}>
                  <Text className={styles.lineLabel}>{item.label}</Text>
                  <Text className={styles.lineValue}>{item.value}</Text>
                </View>
              ))}
              {record.note ? (
                <View className={styles.noteBlock}>
                  <Text className={styles.lineLabel}>备注</Text>
                  <Text className={styles.lineValue}>{record.note}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <View className={styles.disclaimer}>
            <Text>
              估算体重存在约 ±10%～15% 误差，不能替代医院报告与医生判断。
            </Text>
            <Text>本工具仅提供健康科普信息，不构成医疗建议或诊断。</Text>
          </View>
        </View>
      </ScrollView>

      <View className={styles.footer}>
        <View className={styles.actions}>
          <View className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleEdit}>
            <Text className={styles.btnPrimaryText}>编辑</Text>
          </View>
          <View className={`${styles.btn} ${styles.btnDanger}`} onClick={handleDelete}>
            <Text className={styles.btnDangerText}>删除</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
