/**
 * 待产包清单页：勾选状态与服务端同步。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import {
  getHospitalBag,
  patchHospitalBagItem,
  type HospitalBagView,
} from '../../../api/prenatal'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

export default function HospitalBagPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()
  const babyId = router.params.babyId
  const [view, setView] = useState<HospitalBagView | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getHospitalBag(babyId)
      setView(data)
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '加载失败',
        icon: 'none',
      })
    } finally {
      setLoading(false)
    }
  }, [babyId])

  useEffect(() => {
    void load()
  }, [load])

  const handleToggle = useCallback(
    async (itemCode: string, checked: boolean) => {
      if (!view) {
        return
      }
      try {
        await patchHospitalBagItem(itemCode, {
          babyId: view.babyId,
          checked: !checked,
        })
        await load()
      } catch (error) {
        void Taro.showToast({
          title: error instanceof Error ? error.message : '保存失败',
          icon: 'none',
        })
      }
    },
    [load, view],
  )

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <View className={styles.header}>
        <Text className={styles.title}>待产包清单</Text>
        {view ? (
          <Text className={styles.subtitle}>{view.summary.progressText}</Text>
        ) : null}
      </View>

      {loading ? (
        <View className={styles.loading}>
          <Text>加载中...</Text>
        </View>
      ) : null}

      {!loading && view ? (
        <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
          {view.categories.map((category) => {
            const items = view.items.filter((item) => item.category === category.key)
            if (items.length === 0) {
              return null
            }
            return (
              <View key={category.key} className={styles.section}>
                <Text className={styles.sectionTitle}>{category.label}</Text>
                {items.map((item) => (
                  <View
                    key={item.code}
                    className={styles.row}
                    onClick={() => void handleToggle(item.code, item.checked)}
                  >
                    <View
                      className={[
                        styles.checkbox,
                        item.checked ? styles.checkboxChecked : '',
                      ].join(' ')}
                    />
                    <View className={styles.rowBody}>
                      <Text className={styles.rowTitle}>
                        {item.title}
                        {item.required ? ' *' : ''}
                      </Text>
                      <Text className={styles.rowDesc}>{item.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )
          })}
          <Text className={styles.disclaimer}>
            本工具仅提供健康科普信息，不构成医疗建议或诊断。
          </Text>
        </ScrollView>
      ) : null}
    </View>
  )
}
