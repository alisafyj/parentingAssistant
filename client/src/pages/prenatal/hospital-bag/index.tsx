/**
 * 待产包清单页：分类展示、勾选同步、返回与进度总览。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getHospitalBag,
  patchHospitalBagItem,
  type HospitalBagItemView,
  type HospitalBagView,
} from '../../../api/prenatal'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

type BagFilter = 'all' | 'todo' | 'required'

const FILTER_OPTIONS: Array<{ key: BagFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'todo', label: '未准备' },
  { key: 'required', label: '必带' },
]

function matchFilter(item: HospitalBagItemView, filter: BagFilter): boolean {
  if (filter === 'todo') {
    return !item.checked
  }
  if (filter === 'required') {
    return item.required
  }
  return true
}

/** 根据条目勾选状态汇总进度文案（避免勾选后整页 reload） */
function buildBagSummary(items: HospitalBagItemView[]): HospitalBagView['summary'] {
  const total = items.length
  const checked = items.filter((item) => item.checked).length
  const requiredItems = items.filter((item) => item.required)
  const requiredChecked = requiredItems.filter((item) => item.checked).length
  return {
    total,
    checked,
    requiredTotal: requiredItems.length,
    requiredChecked,
    progressText:
      total === 0
        ? '待产包清单准备中'
        : `已准备 ${checked}/${total} 项 · 必带 ${requiredChecked}/${requiredItems.length}`,
  }
}

export default function HospitalBagPage() {
  const router = useRouter()
  const { fontScale } = useAppContext()
  const babyId = router.params.babyId
  const [view, setView] = useState<HospitalBagView | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<BagFilter>('all')

  const load = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true)
    }
    try {
      const data = await getHospitalBag(babyId)
      setView(data)
    } catch (error) {
      void Taro.showToast({
        title: error instanceof Error ? error.message : '加载失败',
        icon: 'none',
      })
    } finally {
      if (!options?.silent) {
        setLoading(false)
      }
    }
  }, [babyId])

  useEffect(() => {
    void load()
  }, [load])

  const progressPercent = useMemo(() => {
    if (!view || view.summary.total === 0) {
      return 0
    }
    return Math.round((view.summary.checked / view.summary.total) * 100)
  }, [view])

  const filteredSections = useMemo(() => {
    if (!view) {
      return []
    }
    return view.categories
      .map((category) => {
        const items = view.items
          .filter((item) => item.category === category.key)
          .filter((item) => matchFilter(item, filter))
        return { category, items }
      })
      .filter((section) => section.items.length > 0)
  }, [filter, view])

  const handleToggle = useCallback(
    async (itemCode: string, checked: boolean) => {
      if (!view) {
        return
      }
      const nextChecked = !checked
      const snapshot = view

      setView((prev) => {
        if (!prev) {
          return prev
        }
        const items = prev.items.map((item) =>
          item.code === itemCode
            ? {
                ...item,
                checked: nextChecked,
                checkedAt: nextChecked ? new Date().toISOString() : null,
              }
            : item,
        )
        return {
          ...prev,
          items,
          summary: buildBagSummary(items),
        }
      })

      try {
        const updated = await patchHospitalBagItem(itemCode, {
          babyId: view.babyId,
          checked: nextChecked,
        })
        setView((prev) => {
          if (!prev) {
            return prev
          }
          const items = prev.items.map((item) =>
            item.code === itemCode ? updated : item,
          )
          return {
            ...prev,
            items,
            summary: buildBagSummary(items),
          }
        })
      } catch (error) {
        setView(snapshot)
        void Taro.showToast({
          title: error instanceof Error ? error.message : '保存失败',
          icon: 'none',
        })
      }
    },
    [view],
  )

  const handleBack = useCallback(() => {
    const pages = Taro.getCurrentPages()
    if (pages.length > 1) {
      void Taro.navigateBack()
      return
    }
    void Taro.switchTab({ url: '/pages/index/index' })
  }, [])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <ScrollView
        className={styles.scroll}
        scrollY
        enhanced
        showScrollbar={false}
        enableFlex
      >
        <View className={styles.scrollInner}>
          <View className={styles.header}>
            <View className={styles.backRow} onClick={handleBack}>
              <Text className={styles.backText}>‹ 返回</Text>
            </View>
            <Text className={styles.title}>
              {view?.intro.title ?? '待产包清单'}
            </Text>
          </View>

          {loading ? (
            <View className={styles.loading}>
              <Text>加载中...</Text>
            </View>
          ) : null}

          {!loading && view ? (
            <>
              <View className={styles.hero}>
                <Text className={styles.heroSubtitle}>{view.intro.subtitle}</Text>
                <View className={styles.progressRow}>
                  <View className={styles.progressTrack}>
                    <View
                      className={styles.progressFill}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </View>
                  <View className={styles.progressMeta}>
                    <Text className={styles.progressPercent}>{progressPercent}%</Text>
                    <Text className={styles.progressText}>
                      {view.summary.progressText}
                    </Text>
                  </View>
                </View>
                <View className={styles.heroTips}>
                  {view.intro.tips.map((tip) => (
                    <View key={tip} className={styles.heroTipRow}>
                      <Text className={styles.heroTipDot}>•</Text>
                      <Text className={styles.heroTipText}>{tip}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View className={styles.filters}>
                {FILTER_OPTIONS.map((option) => (
                  <View
                    key={option.key}
                    className={[
                      styles.filterChip,
                      filter === option.key ? styles.filterChipActive : '',
                    ].join(' ')}
                    onClick={() => setFilter(option.key)}
                  >
                    <Text>{option.label}</Text>
                  </View>
                ))}
              </View>

              {filteredSections.length === 0 ? (
                <View className={styles.emptyFilter}>
                  <Text>当前筛选下暂无条目</Text>
                </View>
              ) : null}

              {filteredSections.map(({ category, items }) => {
                const categoryTotal = view.items.filter(
                  (item) => item.category === category.key,
                ).length
                const categoryChecked = view.items.filter(
                  (item) => item.category === category.key && item.checked,
                ).length

                return (
                  <View key={category.key} className={styles.section}>
                    <View className={styles.sectionHead}>
                      <Text className={styles.sectionIcon}>
                        {category.icon ?? '📦'}
                      </Text>
                      <View className={styles.sectionHeadBody}>
                        <Text className={styles.sectionTitle}>{category.label}</Text>
                        {category.description ? (
                          <Text className={styles.sectionDesc}>
                            {category.description}
                          </Text>
                        ) : null}
                      </View>
                      <Text className={styles.sectionCount}>
                        {categoryChecked}/{categoryTotal}
                      </Text>
                    </View>

                    {items.map((item) => (
                      <View
                        key={item.code}
                        className={[
                          styles.card,
                          item.checked ? styles.cardChecked : '',
                        ].join(' ')}
                        onClick={() => void handleToggle(item.code, item.checked)}
                      >
                        <View className={styles.cardTop}>
                          <View
                            className={[
                              styles.checkbox,
                              item.checked ? styles.checkboxChecked : '',
                            ].join(' ')}
                          >
                            {item.checked ? (
                              <Text className={styles.checkMark}>✓</Text>
                            ) : null}
                          </View>
                          <View className={styles.cardMain}>
                            <View className={styles.cardTitleRow}>
                              <Text
                                className={[
                                  styles.cardTitle,
                                  item.checked ? styles.cardTitleDone : '',
                                ].join(' ')}
                              >
                                {item.title}
                              </Text>
                              {item.required ? (
                                <Text className={styles.badgeRequired}>必带</Text>
                              ) : null}
                              <Text className={styles.badgeWeek}>
                                建议 {item.recommendedStartWeek} 周起
                              </Text>
                            </View>
                            <Text className={styles.cardDesc}>{item.description}</Text>
                            {item.quantityHint ? (
                              <Text className={styles.quantity}>
                                建议准备：{item.quantityHint}
                              </Text>
                            ) : null}
                            {item.tips && item.tips.length > 0 ? (
                              <View className={styles.tipsBox}>
                                <Text className={styles.tipsTitle}>打包小贴士</Text>
                                {item.tips.map((tip) => (
                                  <Text key={tip} className={styles.tipLine}>
                                    · {tip}
                                  </Text>
                                ))}
                              </View>
                            ) : null}
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )
              })}

              <Text className={styles.disclaimer}>
                本工具仅提供健康科普信息，不构成医疗建议或诊断。入院前请以医院清单为准。
              </Text>
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  )
}
