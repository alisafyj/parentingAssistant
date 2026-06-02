/**
 * 健康日程 - 手动添加 / 补录记录
 */
import { Input, Picker, ScrollView, Switch, Text, Textarea, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createHealthScheduleItem,
  listHealthScheduleDefinitions,
  type HealthScheduleDefinitionView,
  type HealthScheduleType,
} from '../../../../api/health-schedule'
import { useAppContext } from '../../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../../utils/font-scale'
import { ApiBusinessError } from '../../../../types/api'
import { getHealthScheduleNavMetrics } from '../utils/nav-layout'
import { getDefinitionCategoryLabel } from '../utils/schedule-helpers'
import styles from './index.module.scss'

type AddMode = 'definition' | 'custom'

function formatToday(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function VaccineScheduleAddPage() {
  const router = useRouter()
  const { currentBaby, fontScale } = useAppContext()
  const navMetrics = useMemo(() => getHealthScheduleNavMetrics(), [])
  const babyId = router.params.babyId ?? currentBaby?.id

  const [mode, setMode] = useState<AddMode>('definition')
  const [scheduleType, setScheduleType] = useState<HealthScheduleType>('vaccine')
  const [definitions, setDefinitions] = useState<HealthScheduleDefinitionView[]>([])
  const [selectedDefId, setSelectedDefId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [doseLabel, setDoseLabel] = useState('')
  const [plannedDate, setPlannedDate] = useState(formatToday())
  const [markCompleted, setMarkCompleted] = useState(false)
  const [actualDate, setActualDate] = useState(formatToday())
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const loadDefinitions = useCallback(async () => {
    if (!babyId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const list = await listHealthScheduleDefinitions({
        scheduleType,
        forBabyId: babyId,
      })
      setDefinitions(list)
      setSelectedDefId(null)
    } catch {
      void Taro.showToast({ title: '加载标准库失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }, [babyId, scheduleType])

  useEffect(() => {
    void loadDefinitions()
  }, [loadDefinitions])

  const selectedDef = useMemo(
    () => definitions.find((d) => d.id === selectedDefId) ?? null,
    [definitions, selectedDefId],
  )

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!babyId || submitting) {
      return
    }
    if (mode === 'definition' && !selectedDefId) {
      void Taro.showToast({ title: '请选择标准库条目', icon: 'none' })
      return
    }
    if (mode === 'custom' && !title.trim()) {
      void Taro.showToast({ title: '请填写名称', icon: 'none' })
      return
    }
    if (markCompleted && !actualDate) {
      void Taro.showToast({ title: '请填写实际日期', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      await createHealthScheduleItem(babyId, {
        scheduleType,
        definitionId: mode === 'definition' ? selectedDefId! : undefined,
        title: mode === 'custom' ? title.trim() : undefined,
        doseLabel: mode === 'custom' && doseLabel ? doseLabel : undefined,
        plannedDate,
        status: markCompleted ? 'completed' : 'pending',
        actualDate: markCompleted ? actualDate : undefined,
        note: note.trim() || undefined,
      })
      void Taro.showToast({ title: '已添加', icon: 'success' })
      setTimeout(() => void Taro.navigateBack(), 400)
    } catch (e: unknown) {
      const msg =
        e instanceof ApiBusinessError ? e.message : e instanceof Error ? e.message : '添加失败'
      void Taro.showToast({ title: msg, icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }, [
    actualDate,
    babyId,
    doseLabel,
    markCompleted,
    mode,
    note,
    plannedDate,
    scheduleType,
    selectedDefId,
    submitting,
    title,
  ])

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
        <Text className={styles.title}>添加记录</Text>
      </View>

      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.modeRow}>
          <Text
            className={`${styles.modeChip} ${mode === 'definition' ? styles.modeChipActive : ''}`}
            onClick={() => setMode('definition')}
          >
            从标准库选择
          </Text>
          <Text
            className={`${styles.modeChip} ${mode === 'custom' ? styles.modeChipActive : ''}`}
            onClick={() => setMode('custom')}
          >
            自定义记录
          </Text>
        </View>

        <View className={styles.card}>
          <Text className={styles.label}>类型</Text>
          <View className={styles.typeRow}>
            <Text
              className={`${styles.typeChip} ${scheduleType === 'vaccine' ? styles.typeChipActive : ''}`}
              onClick={() => setScheduleType('vaccine')}
            >
              疫苗
            </Text>
            <Text
              className={`${styles.typeChip} ${scheduleType === 'checkup' ? styles.typeChipActive : ''}`}
              onClick={() => setScheduleType('checkup')}
            >
              儿保
            </Text>
          </View>
        </View>

        {mode === 'definition' ? (
          <View className={styles.card}>
            <Text className={styles.label}>选择条目</Text>
            {loading ? (
              <Text className={styles.defMeta}>加载中…</Text>
            ) : (
              definitions.map((def) => {
                const disabled = def.alreadyInPlan
                const active = def.id === selectedDefId
                const categoryLabel = getDefinitionCategoryLabel(def)
                const tagClass =
                  def.scheduleType === 'checkup'
                    ? styles.defTagCheckup
                    : def.vaccineClass === 'class2'
                      ? styles.defTagClass2
                      : styles.defTagClass1
                return (
                  <View
                    key={def.id}
                    className={`${styles.defItem} ${active ? styles.defItemActive : ''} ${disabled ? styles.defItemDisabled : ''}`}
                    onClick={() => {
                      if (disabled) {
                        void Taro.showToast({ title: '该针次已在计划中', icon: 'none' })
                        return
                      }
                      setSelectedDefId(def.id)
                      if (!markCompleted) {
                        setPlannedDate(formatToday())
                      }
                    }}
                  >
                    <View className={styles.defItemMain}>
                      <Text className={styles.defName}>
                        {active ? '✓ ' : ''}
                        {def.name}
                        {def.doseLabel ? ` ${def.doseLabel}` : ''}
                      </Text>
                      {def.alreadyInPlan ? (
                        <Text className={styles.defStatus}>已在计划中</Text>
                      ) : (
                        <Text className={`${styles.defTag} ${tagClass}`}>{categoryLabel}</Text>
                      )}
                    </View>
                  </View>
                )
              })
            )}
          </View>
        ) : (
          <View className={styles.card}>
            <View className={styles.field}>
              <Text className={styles.label}>名称</Text>
              <Input
                className={styles.input}
                value={title}
                maxlength={128}
                placeholder="如：外地接种乙肝加强"
                onInput={(e) => setTitle(e.detail.value)}
              />
            </View>
            <View className={styles.field}>
              <Text className={styles.label}>剂次（选填）</Text>
              <Input
                className={styles.input}
                value={doseLabel}
                maxlength={32}
                placeholder="如：第2剂"
                onInput={(e) => setDoseLabel(e.detail.value)}
              />
            </View>
          </View>
        )}

        <View className={styles.card}>
          <View className={styles.field}>
            <Text className={styles.label}>计划日期</Text>
            <Picker
              mode="date"
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.detail.value)}
            >
              <View className={styles.pickerRow}>
                <Text className={styles.pickerValue}>{plannedDate}</Text>
                <Text className={styles.pickerArrow}>›</Text>
              </View>
            </Picker>
          </View>

          <View className={styles.rowField}>
            <Text className={styles.rowLabel}>标记为已完成</Text>
            <Switch checked={markCompleted} onChange={(e) => setMarkCompleted(e.detail.value)} />
          </View>

          {markCompleted ? (
            <View className={styles.field}>
              <Text className={styles.label}>实际日期</Text>
              <Picker
                mode="date"
                value={actualDate}
                onChange={(e) => setActualDate(e.detail.value)}
              >
                <View className={styles.pickerRow}>
                  <Text className={styles.pickerValue}>{actualDate}</Text>
                  <Text className={styles.pickerArrow}>›</Text>
                </View>
              </Picker>
            </View>
          ) : null}

          <View className={`${styles.field} ${styles.fieldLast}`}>
            <Text className={styles.label}>备注（选填）</Text>
            <Textarea
              className={styles.textarea}
              value={note}
              maxlength={500}
              placeholder="接种点、反应等"
              placeholderClass={styles.inputPlaceholder}
              onInput={(e) => setNote(e.detail.value)}
            />
          </View>
        </View>

        {selectedDef?.tips ? (
          <View className={styles.tipsCard}>
            <Text className={styles.tipsText}>{selectedDef.tips}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View className={styles.footer}>
        <Text className={styles.disclaimer}>
          本工具仅提供健康科普信息与日程记录辅助，不构成医疗建议或诊断。
        </Text>
        <Text
          className={`${styles.submitBtn} ${submitting ? styles.submitBtnDisabled : ''}`}
          onClick={() => !submitting && void handleSubmit()}
        >
          {submitting ? '提交中…' : '保存'}
        </Text>
      </View>
    </View>
  )
}
