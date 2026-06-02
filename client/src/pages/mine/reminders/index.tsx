/**
 * 我的-提醒管理：订阅偏好与微信授权。
 */
import { Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getReminderPreferences,
  updateReminderPreferences,
  type ReminderPreferenceView,
} from '../../../api/reminder'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

type ReminderKey = 'vaccineEnabled' | 'checkupEnabled' | 'dailySummaryEnabled'

const REMINDER_ROWS: Array<{ key: ReminderKey; title: string; desc: string; templateKey: keyof ReminderPreferenceView['templateIds'] }> = [
  { key: 'vaccineEnabled', title: '疫苗提醒', desc: '接种日前后推送提醒', templateKey: 'vaccine' },
  { key: 'checkupEnabled', title: '儿保提醒', desc: '定期儿保检查提醒', templateKey: 'checkup' },
  { key: 'dailySummaryEnabled', title: '每日总结', desc: '每日喂养与睡眠小结', templateKey: 'dailySummary' },
]

const ADVANCE_OPTIONS = [
  { label: '当天提醒', value: 0 },
  { label: '提前 1 天', value: 1 },
  { label: '提前 2 天', value: 2 },
  { label: '提前 3 天', value: 3 },
]

function getHeaderPaddingTop(): string {
  try {
    const height = Taro.getSystemInfoSync().statusBarHeight ?? 0
    return `${height + 22}px`
  } catch {
    return '92rpx'
  }
}

export default function RemindersPage() {
  const { currentBaby, fontScale } = useAppContext()
  const headerPaddingTop = useMemo(getHeaderPaddingTop, [])
  const [pref, setPref] = useState<ReminderPreferenceView | null>(null)
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<ReminderKey | null>(null)

  const load = useCallback(async () => {
    if (!currentBaby?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const data = await getReminderPreferences(currentBaby.id)
      setPref(data)
    } finally {
      setLoading(false)
    }
  }, [currentBaby?.id])

  useEffect(() => {
    void load()
  }, [load])

  const handleBack = useCallback(() => {
    void Taro.navigateBack()
  }, [])

  const requestSubscribe = useCallback(
    async (templateId: string | null): Promise<Record<string, string>> => {
      if (!templateId) {
        return {}
      }
      try {
        const res = await Taro.requestSubscribeMessage({ tmplIds: [templateId] })
        return { [templateId]: res[templateId] ?? 'reject' }
      } catch {
        return { [templateId]: 'reject' }
      }
    },
    [],
  )

  const handleToggle = useCallback(
    async (key: ReminderKey, templateKey: keyof ReminderPreferenceView['templateIds']) => {
      if (!currentBaby?.id || !pref) {
        return
      }
      const nextValue = !pref[key]
      if (nextValue) {
        setSavingKey(key)
        const templateId = pref.templateIds[templateKey]
        const subscriptionState = await requestSubscribe(templateId)
        if (templateId && subscriptionState[templateId] !== 'accept') {
          void Taro.showToast({ title: '需授权订阅消息才能开启', icon: 'none' })
          setSavingKey(null)
          return
        }
        try {
          const updated = await updateReminderPreferences(currentBaby.id, {
            [key]: true,
            subscriptionState,
          })
          setPref(updated)
        } finally {
          setSavingKey(null)
        }
        return
      }

      setSavingKey(key)
      try {
        const updated = await updateReminderPreferences(currentBaby.id, { [key]: false })
        setPref(updated)
      } finally {
        setSavingKey(null)
      }
    },
    [currentBaby?.id, pref, requestSubscribe],
  )

  const handleAdvanceChange = useCallback(
    async (event: { detail: { value: string } }) => {
      if (!currentBaby?.id || !pref) {
        return
      }
      const index = Number(event.detail.value)
      const advanceDays = ADVANCE_OPTIONS[index]?.value ?? 0
      const updated = await updateReminderPreferences(currentBaby.id, { advanceDays })
      setPref(updated)
    },
    [currentBaby?.id, pref],
  )

  const advanceIndex = Math.max(
    0,
    ADVANCE_OPTIONS.findIndex((option) => option.value === pref?.advanceDays),
  )

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header} style={{ paddingTop: headerPaddingTop }}>
        <Text className={styles.back} onClick={handleBack}>
          ‹
        </Text>
        <Text className={styles.title}>提醒管理</Text>
      </View>

      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        {!currentBaby?.id ? (
          <View className={styles.empty}>
            <Text>请先创建宝宝档案</Text>
          </View>
        ) : loading ? (
          <View className={styles.empty}>
            <Text>加载中…</Text>
          </View>
        ) : pref ? (
          <View className={styles.card}>
            <Text className={styles.hint}>
              开启提醒需微信订阅授权。模板 ID 未配置时，偏好仍会保存，推送以 mock 日志记录。
            </Text>

            {REMINDER_ROWS.map((row) => (
              <View key={row.key} className={styles.row}>
                <View className={styles.rowText}>
                  <Text className={styles.rowTitle}>{row.title}</Text>
                  <Text className={styles.rowDesc}>{row.desc}</Text>
                </View>
                <View
                  className={`${styles.switch} ${pref[row.key] ? styles.switchOn : ''} ${savingKey === row.key ? styles.switchDisabled : ''}`}
                  onClick={() => {
                    if (savingKey) {
                      return
                    }
                    void handleToggle(row.key, row.templateKey)
                  }}
                >
                  <View className={styles.switchThumb} />
                </View>
              </View>
            ))}

            <View className={styles.row}>
              <View className={styles.rowText}>
                <Text className={styles.rowTitle}>提前时间</Text>
                <Text className={styles.rowDesc}>选择提醒提前量</Text>
              </View>
              <Picker
                mode='selector'
                range={ADVANCE_OPTIONS.map((o) => o.label)}
                value={advanceIndex}
                onChange={handleAdvanceChange}
              >
                <Text className={styles.pickerValue}>{ADVANCE_OPTIONS[advanceIndex].label}</Text>
              </Picker>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  )
}
