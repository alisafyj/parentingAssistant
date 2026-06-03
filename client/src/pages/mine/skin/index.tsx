/**
 * 皮肤与模式：字体大小、主题色（见 docs/mine-skin-prd.md）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback } from 'react'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import { useAppContext } from '../../../context/AppContext'
import { FONT_SCALE_CLASS_MAP, type AppFontScale } from '../../../utils/font-scale'
import type { AppAccent } from '../../../utils/app-accent'
import styles from './index.module.scss'

const FONT_OPTIONS: Array<{ scale: AppFontScale; label: string }> = [
  { scale: 'small', label: '小' },
  { scale: 'medium', label: '标准' },
  { scale: 'large', label: '大' },
]

const ACCENT_OPTIONS: Array<{ accent: AppAccent; label: string; className: string }> = [
  { accent: 'warm', label: '暖粉', className: styles.swatchWarm },
  { accent: 'mint', label: '薄荷', className: styles.swatchMint },
  { accent: 'calm', label: '静谧蓝', className: styles.swatchCalm },
]

export default function MineSkinPage() {
  const { fontScale, appAccent, setFontScale, setAppAccent } = useAppContext()

  const handleFont = useCallback(
    (scale: AppFontScale) => {
      setFontScale(scale)
      void Taro.showToast({ title: '字体已更新', icon: 'none' })
    },
    [setFontScale],
  )

  const handleAccent = useCallback(
    (accent: AppAccent) => {
      setAppAccent(accent)
      void Taro.showToast({ title: '主题色已更新', icon: 'none' })
    },
    [setAppAccent],
  )

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <SubPageNavHeader title='皮肤与模式' />
      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.section}>
          <Text className={styles.sectionTitle}>字体大小</Text>
          <View className={styles.choiceRow}>
            {FONT_OPTIONS.map((item) => (
              <Text
                key={item.scale}
                className={
                  fontScale === item.scale ? styles.choiceActive : styles.choice
                }
                onClick={() => handleFont(item.scale)}
              >
                {item.label}
              </Text>
            ))}
          </View>
          <Text className={styles.hint}>调整后各页面文字会同步缩放，便于长辈阅读。</Text>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>主题色</Text>
          <View className={styles.swatchRow}>
            {ACCENT_OPTIONS.map((item) => (
              <View
                key={item.accent}
                className={`${styles.swatch} ${item.className} ${
                  appAccent === item.accent ? styles.swatchActive : ''
                }`}
                onClick={() => handleAccent(item.accent)}
              >
                <Text className={styles.swatchLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
          <Text className={styles.hint}>影响底部 Tab 选中色等主色点缀，不改变内容布局。</Text>
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>显示模式</Text>
          <Text className={styles.disabledRow}>深色模式即将上线，当前仅提供浅色阅读体验。</Text>
        </View>
      </ScrollView>
    </View>
  )
}
