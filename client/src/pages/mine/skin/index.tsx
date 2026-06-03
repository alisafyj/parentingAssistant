/**
 * 皮肤与模式：字体大小（见 docs/mine-skin-prd.md）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback } from 'react'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP, type AppFontScale } from '../../../utils/font-scale'
import styles from './index.module.scss'

const FONT_OPTIONS: Array<{ scale: AppFontScale; label: string }> = [
  { scale: 'small', label: '小' },
  { scale: 'medium', label: '标准' },
  { scale: 'large', label: '大' },
]

export default function MineSkinPage() {
  const { fontScale, setFontScale } = useAppContext()

  const handleFont = useCallback(
    (scale: AppFontScale) => {
      setFontScale(scale)
      void Taro.showToast({ title: '字体已更新', icon: 'none' })
    },
    [setFontScale],
  )

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <SubPageNavHeader title='皮肤与模式' />
      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.section}>
          <Text className={styles.sectionTitle}>字体大小</Text>
          <View className={styles.choiceRow}>
            {FONT_OPTIONS.map((item) => (
              <View
                key={item.scale}
                className={
                  fontScale === item.scale ? styles.choiceItemActive : styles.choiceItem
                }
                onClick={() => handleFont(item.scale)}
              >
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
          <Text className={styles.hint}>调整后各页面文字会同步缩放，便于长辈阅读。</Text>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>显示模式</Text>
          <Text className={styles.disabledRow}>深色模式即将上线，当前仅提供浅色阅读体验。</Text>
        </View>
      </ScrollView>
    </View>
  )
}
