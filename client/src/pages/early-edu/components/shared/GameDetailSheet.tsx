/**
 * 游戏详情浮层。
 */
import { Image, ScrollView, Text, View } from '@tarojs/components'
import type { GameDetailView } from '../../../../api/education'
import { MODULE_EMOJI } from '../../constants'
import styles from '../../index.module.scss'

export interface GameDetailSheetProps {
  detail: GameDetailView
  onClose: () => void
}

export function GameDetailSheet({ detail, onClose }: GameDetailSheetProps) {
  return (
    <View className={styles.sheetOverlay} catchMove>
      <View className={styles.sheetMask} onClick={onClose} catchMove />
      <View className={styles.detailPanel} catchMove>
        <View className={styles.detailHero}>
          {detail.coverImage ? (
            <Image className={styles.detailImage} src={detail.coverImage} mode='aspectFill' />
          ) : (
            <Text className={styles.detailEmoji}>{MODULE_EMOJI[detail.module]}</Text>
          )}
        </View>
        <ScrollView className={styles.detailScroll} scrollY enhanced showScrollbar={false}>
          <View className={styles.detailHeader}>
            <Text className={styles.detailTitle}>{detail.title}</Text>
            <Text className={styles.modulePill}>{detail.moduleLabel}</Text>
          </View>
          <Text className={styles.detailText}>{detail.purpose ?? detail.description}</Text>
          {detail.materials ? (
            <Text className={styles.detailText}>材料：{detail.materials}</Text>
          ) : null}
          {detail.steps?.length ? (
            <View className={styles.stepList}>
              {detail.steps.map((step, index) => (
                <View key={`${detail.id}-${index}`} className={styles.stepItem}>
                  <Text className={styles.stepIndex}>{index + 1}</Text>
                  <Text className={styles.stepText}>
                    {String(step.title ?? `步骤 ${index + 1}`)}：{String(step.desc ?? '')}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          {detail.tips ? <Text className={styles.safeTip}>安全提示：{detail.tips}</Text> : null}
          {detail.source ? <Text className={styles.sourceText}>来源：{detail.source}</Text> : null}
        </ScrollView>
        <View className={styles.detailClose} onClick={onClose}>
          <Text>关闭</Text>
        </View>
      </View>
    </View>
  )
}
