/**
 * 胎儿体重趋势（简易柱状对比，≥2 条记录）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  listPrenatalUltrasoundRecords,
  type PrenatalUltrasoundRecord,
} from '../../../api/growth'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

export default function PrenatalUltrasoundTrendPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()
  const babyId = router.params.babyId ?? ''
  const [records, setRecords] = useState<PrenatalUltrasoundRecord[]>([])

  const load = useCallback(async () => {
    if (!babyId) {
      return
    }
    const list = await listPrenatalUltrasoundRecords(babyId)
    const withWeight = list
      .filter((item) => item.efwGrams != null)
      .sort((a, b) => a.examDate.localeCompare(b.examDate))
    setRecords(withWeight)
  }, [babyId])

  useEffect(() => {
    void load()
  }, [load])

  const maxGrams = useMemo(() => {
    if (records.length === 0) {
      return 1
    }
    return Math.max(...records.map((item) => item.efwGrams ?? 0), 1)
  }, [records])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header}>
        <Text className={styles.back} onClick={() => void Taro.navigateBack()}>
          ‹ 返回
        </Text>
        <Text className={styles.title}>体重趋势</Text>
      </View>

      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.list}>
          {records.map((item) => {
            const width = `${Math.round(((item.efwGrams ?? 0) / maxGrams) * 100)}%`
            return (
              <View
                key={item.id}
                className={styles.item}
                onClick={() => {
                  void Taro.navigateTo({
                    url: `/pages/growth/prenatal-ultrasound-detail/index?babyId=${babyId}&recordId=${item.id}`,
                  })
                }}
              >
                <View className={styles.row}>
                  <Text className={styles.date}>
                    {item.examDate} · 孕{item.pregnancyWeek}周
                  </Text>
                  <Text className={styles.grams}>
                    {item.efwGrams} g
                    {item.efwPercentile != null
                      ? ` P${item.efwPercentile}`
                      : ''}
                  </Text>
                </View>
                <View className={styles.barWrap}>
                  <View className={styles.bar} style={{ width }} />
                </View>
              </View>
            )
          })}
        </View>
        <Text className={styles.hint}>
          趋势图仅供对照历次产检估算体重，不能替代医院报告。
        </Text>
      </ScrollView>
    </View>
  )
}
