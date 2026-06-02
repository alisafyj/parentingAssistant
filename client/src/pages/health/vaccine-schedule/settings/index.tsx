/**
 * 健康日程 - 管理接种计划（二类疫苗开关、五联替代）
 */
import { ScrollView, Switch, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getHealthSchedulePreferences,
  previewHealthSchedulePreferences,
  updateHealthSchedulePreferences,
  type HealthSchedulePlanPreferencesView,
  type HealthScheduleVaccineSeriesKey,
} from '../../../../api/health-schedule'
import { useAppContext } from '../../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../../utils/font-scale'
import { getHealthScheduleNavMetrics } from '../utils/nav-layout'
import styles from './index.module.scss'

export default function VaccineScheduleSettingsPage() {
  const router = useRouter()
  const { currentBaby, fontScale } = useAppContext()
  const navMetrics = useMemo(() => getHealthScheduleNavMetrics(), [])
  const babyId = router.params.babyId ?? currentBaby?.id

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [usePenta, setUsePenta] = useState(true)
  const [enabledSeries, setEnabledSeries] = useState<HealthScheduleVaccineSeriesKey[]>([])
  const [seriesOptions, setSeriesOptions] = useState<
    HealthSchedulePlanPreferencesView['seriesOptions']
  >([])

  const load = useCallback(async () => {
    if (!babyId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const pref = await getHealthSchedulePreferences(babyId)
      setUsePenta(pref.usePentavalentReplacement)
      setEnabledSeries(pref.enabledSeries)
      setSeriesOptions(pref.seriesOptions)
    } catch {
      void Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }, [babyId])

  useEffect(() => {
    void load()
  }, [load])

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const toggleSeries = useCallback((key: HealthScheduleVaccineSeriesKey, on: boolean) => {
    setEnabledSeries((prev) => {
      if (on) {
        return prev.includes(key) ? prev : [...prev, key]
      }
      return prev.filter((k) => k !== key)
    })
  }, [])

  const handleSave = useCallback(async () => {
    if (!babyId || saving) {
      return
    }
    const payload = {
      usePentavalentReplacement: usePenta,
      enabledSeries,
    }
    setSaving(true)
    try {
      const preview = await previewHealthSchedulePreferences(babyId, payload)
      const runSave = async () => {
        await updateHealthSchedulePreferences(babyId, payload)
        void Taro.showToast({ title: '计划已更新', icon: 'success' })
        setTimeout(() => void Taro.navigateBack(), 400)
      }
      if (preview.pendingToSkipCount > 0) {
        const res = await Taro.showModal({
          title: '确认更新计划',
          content: `将跳过 ${preview.pendingToSkipCount} 条未来提醒，已完成记录会保留。是否继续？`,
          confirmText: '继续',
        })
        if (res.confirm) {
          await runSave()
        }
      } else {
        await runSave()
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '保存失败'
      void Taro.showToast({ title: msg, icon: 'none' })
    } finally {
      setSaving(false)
    }
  }, [babyId, enabledSeries, saving, usePenta])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View
        className={styles.header}
        style={{
          paddingTop: `${navMetrics.headerPaddingTopPx}px`,
          paddingRight: `${navMetrics.headerPaddingRightPx}px`,
        }}
      >
        <Text className={styles.back} onClick={handleBack}>
          ‹
        </Text>
        <Text className={styles.title}>管理接种计划</Text>
      </View>

      {loading ? (
        <View className={styles.empty}>
          <Text>加载中…</Text>
        </View>
      ) : !babyId ? (
        <View className={styles.empty}>
          <Text>请先创建宝宝档案</Text>
        </View>
      ) : (
        <>
          <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
            <Text className={styles.intro}>
              调整后将更新未来待完成项，已完成记录保留。一类疫苗按国家免疫规划自动纳入，不可关闭。
            </Text>

            <View className={`${styles.card} ${styles.cardHighlight}`}>
              <View className={styles.cardTitleRow}>
                <View className={styles.cardAccent} />
                <Text className={styles.cardTitle}>五联与一类替代</Text>
              </View>
              <Text className={styles.cardDesc}>
                开启后使用五联疫苗，不再单独提醒百白破第1-3剂、脊灰灭活第1-2剂（与常见门诊方案一致）。
              </Text>
              <View className={styles.switchRow}>
                <View className={styles.rowLabel}>
                  <Text className={styles.rowName}>使用五联替代前期剂次</Text>
                  <Text className={styles.rowMeta}>推荐与门诊方案一致时开启</Text>
                </View>
                <Switch checked={usePenta} onChange={(e) => setUsePenta(e.detail.value)} />
              </View>
            </View>

            <View className={styles.card}>
              <View className={styles.cardTitleRow}>
                <View className={`${styles.cardAccent} ${styles.cardAccentMint}`} />
                <Text className={styles.cardTitle}>二类疫苗（自愿）</Text>
              </View>
              <Text className={styles.cardDesc}>
                非免疫规划疫苗为自愿接种，可按家庭计划选择是否纳入提醒。
              </Text>
              <View className={styles.seriesList}>
                {seriesOptions.map((opt) => (
                  <View key={opt.key} className={styles.seriesItem}>
                    <View className={styles.rowLabel}>
                      <Text className={styles.rowName}>{opt.label}</Text>
                      <Text className={styles.rowMeta}>{opt.doseCount} 剂</Text>
                    </View>
                    <Switch
                      checked={enabledSeries.includes(opt.key)}
                      onChange={(e) => toggleSeries(opt.key, e.detail.value)}
                    />
                  </View>
                ))}
              </View>
            </View>

            <Text className={styles.scrollDisclaimer}>
              本工具仅提供健康科普信息与日程记录辅助，不构成医疗建议或诊断。
            </Text>
          </ScrollView>

          <View className={styles.footer}>
            <Text
              className={`${styles.saveBtn} ${saving ? styles.saveBtnDisabled : ''}`}
              onClick={() => void handleSave()}
            >
              {saving ? '保存中…' : '保存并更新计划'}
            </Text>
          </View>
        </>
      )}
    </View>
  )
}
