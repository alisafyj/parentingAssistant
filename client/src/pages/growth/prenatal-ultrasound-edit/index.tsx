/**
 * 孕期 B 超记录录入/编辑（按检查日覆盖）
 */
import { Input, Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getPrenatalUltrasoundRecord,
  upsertPrenatalUltrasoundRecord,
  type UpsertPrenatalUltrasoundPayload,
} from '../../../api/growth'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import { getFetalReferenceHints } from '../utils/fetal-reference-hints'
import { toYmd } from '../utils/date'
import { MeasureField } from './components/MeasureField'
import styles from './index.module.scss'

function parseOptionalNumber(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return undefined
  }
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : undefined
}

function parseWeekInput(value: string, fallback: number): number {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return fallback
  }
  return Math.max(4, Math.min(42, Math.round(num)))
}

function parseDayInput(value: string, fallback: number): number {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return fallback
  }
  return Math.max(0, Math.min(6, Math.round(num)))
}

export default function PrenatalUltrasoundEditPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()
  const babyId = router.params.babyId ?? ''
  const recordId = router.params.recordId
  const defaultWeek = router.params.pregnancyWeek ?? '28'
  const defaultDay = router.params.pregnancyDay ?? '0'
  const [examDate, setExamDate] = useState(toYmd(new Date()))
  const [pregnancyWeek, setPregnancyWeek] = useState(defaultWeek)
  const [pregnancyDay, setPregnancyDay] = useState(defaultDay)
  const [bpdMm, setBpdMm] = useState('')
  const [acMm, setAcMm] = useState('')
  const [flMm, setFlMm] = useState('')
  const [hcMm, setHcMm] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const hints = useMemo(
    () =>
      getFetalReferenceHints(
        parseWeekInput(pregnancyWeek, 28),
        parseDayInput(pregnancyDay, 0),
      ),
    [pregnancyWeek, pregnancyDay],
  )

  const loadRecord = useCallback(async () => {
    if (!recordId || !babyId) {
      return
    }
    try {
      const row = await getPrenatalUltrasoundRecord(babyId, recordId)
      setExamDate(row.examDate)
      setPregnancyWeek(String(row.pregnancyWeek))
      setPregnancyDay(String(row.pregnancyDay))
      setBpdMm(row.bpdMm != null ? String(row.bpdMm) : '')
      setAcMm(row.acMm != null ? String(row.acMm) : '')
      setFlMm(row.flMm != null ? String(row.flMm) : '')
      setHcMm(row.hcMm != null ? String(row.hcMm) : '')
      setNote(row.note ?? '')
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '加载失败',
        icon: 'none',
      })
    }
  }, [babyId, recordId])

  useEffect(() => {
    void loadRecord()
  }, [loadRecord])

  const handleSubmit = async () => {
    if (!babyId) {
      return
    }
    const payload: UpsertPrenatalUltrasoundPayload = {
      examDate,
      pregnancyWeek: parseWeekInput(pregnancyWeek, 28),
      pregnancyDay: parseDayInput(pregnancyDay, 0),
      bpdMm: parseOptionalNumber(bpdMm),
      acMm: parseOptionalNumber(acMm),
      flMm: parseOptionalNumber(flMm),
      hcMm: parseOptionalNumber(hcMm),
      note: note.trim() || undefined,
    }
    if (
      payload.bpdMm == null &&
      payload.acMm == null &&
      payload.flMm == null &&
      payload.hcMm == null
    ) {
      void Taro.showToast({ title: '请至少填写一项测量值', icon: 'none' })
      return
    }
    setSubmitting(true)
    try {
      await upsertPrenatalUltrasoundRecord(babyId, payload)
      void Taro.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => {
        void Taro.navigateBack()
      }, 400)
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '保存失败',
        icon: 'none',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const pageTitle = recordId ? '编辑 B 超记录' : '添加 B 超记录'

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
            <Text className={styles.title}>{pageTitle}</Text>
            <Text className={styles.subtitle}>
              按超声报告填写，系统将估算体重并给出同孕周百分位参考（科普用途）。
            </Text>
          </View>

          <View className={styles.hero}>
            <Text className={styles.heroBadge}>本周参考</Text>
            <Text className={styles.heroWeek}>{hints.heroWeekText}</Text>
            {hints.heroWeight ? (
              <Text className={styles.heroWeight}>
                体重约 {hints.heroWeight}
              </Text>
            ) : null}
            <Text className={styles.heroTip}>
              下方 placeholder 为同孕周 P10–P90 常见范围，可与报告对照填写。
            </Text>
          </View>

          <View className={styles.section}>
            <View className={styles.sectionHead}>
              <View className={styles.sectionDot} />
              <Text className={styles.sectionTitle}>基本信息</Text>
            </View>
            <View className={styles.card}>
              <View className={styles.field}>
                <View className={styles.labelRow}>
                  <Text className={styles.label}>检查日期</Text>
                </View>
                <Picker
                  mode="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.detail.value)}
                >
                  <View className={styles.pickerRow}>
                    <Text className={styles.pickerValue}>{examDate}</Text>
                    <Text className={styles.pickerArrow}>›</Text>
                  </View>
                </Picker>
              </View>

              <View className={styles.row2}>
                <View className={styles.field}>
                  <View className={styles.labelRow}>
                    <Text className={styles.label}>孕周</Text>
                  </View>
                  <Text className={styles.rangeHint}>
                    {hints.pregnancyWeekLabel}
                  </Text>
                  <Input
                    className={styles.input}
                    type="number"
                    placeholder={hints.pregnancyWeekLabel}
                    placeholderClass={styles.inputPlaceholder}
                    value={pregnancyWeek}
                    onInput={(e) => setPregnancyWeek(e.detail.value)}
                  />
                </View>
                <View className={styles.field}>
                  <View className={styles.labelRow}>
                    <Text className={styles.label}>孕天</Text>
                  </View>
                  <Text className={styles.rangeHint}>
                    {hints.pregnancyDayLabel}
                  </Text>
                  <Input
                    className={styles.input}
                    type="number"
                    placeholder={hints.pregnancyDayLabel}
                    placeholderClass={styles.inputPlaceholder}
                    value={pregnancyDay}
                    onInput={(e) => setPregnancyDay(e.detail.value)}
                  />
                </View>
              </View>
            </View>
          </View>

          <View className={styles.section}>
            <View className={styles.sectionHead}>
              <View className={styles.sectionDot} />
              <Text className={styles.sectionTitle}>B 超测量（mm）</Text>
            </View>
            <View className={styles.card}>
              <MeasureField
                label="双顶径 BPD"
                rangeHint={hints.bpd}
                placeholder={hints.bpd}
                value={bpdMm}
                onInput={setBpdMm}
              />
              <MeasureField
                label="腹围 AC"
                rangeHint="建议与 FL 一起填写，便于估算体重"
                placeholder={hints.ac}
                value={acMm}
                onInput={setAcMm}
              />
              <MeasureField
                label="股骨长 FL"
                rangeHint="建议与 AC 一起填写"
                placeholder={hints.fl}
                value={flMm}
                onInput={setFlMm}
              />
              <MeasureField
                label="头围 HC"
                optional
                rangeHint={hints.hc}
                placeholder={hints.hc}
                value={hcMm}
                onInput={setHcMm}
              />
            </View>
          </View>

          <View className={styles.section}>
            <View className={styles.sectionHead}>
              <View className={styles.sectionDot} />
              <Text className={styles.sectionTitle}>备注</Text>
            </View>
            <View className={styles.card}>
              <MeasureField
                label="检查说明"
                optional
                placeholder={hints.note}
                value={note}
                onInput={setNote}
                inputType="text"
              />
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
        <View className={styles.footerBackdrop} />
        <View
          className={`${styles.submit} ${submitting ? styles.submitDisabled : ''}`}
          onClick={() => {
            if (!submitting) {
              void handleSubmit()
            }
          }}
        >
          <Text className={styles.submitText}>
            {submitting ? '保存中…' : '保存并计算百分位'}
          </Text>
        </View>
      </View>
    </View>
  )
}
