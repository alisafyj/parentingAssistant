/**
 * 游戏详情浮层。
 */
import { ScrollView, Text, Video, View } from '@tarojs/components'
import { MediaImage } from '../../../../components/base/MediaImage'
import type { GameDetailView } from '../../../../api/education'
import { ContentCoverImage } from '../../../../components/business/ContentCoverImage'
import { MODULE_EMOJI, TAB_BAR_SAFE_HEIGHT } from '../../constants'
import styles from '../../index.module.scss'

export interface GameDetailSheetProps {
  detail: GameDetailView
  previewMode?: boolean
  onClose: () => void
}

export function GameDetailSheet({
  detail,
  previewMode = false,
  onClose,
}: GameDetailSheetProps) {
  return (
    <View className={styles.sheetOverlay} catchMove>
      <View className={styles.sheetMask} onClick={onClose} catchMove />
      <View
        className={styles.detailPanel}
        catchMove
        style={{ paddingBottom: TAB_BAR_SAFE_HEIGHT }}
      >
        <View className={styles.detailHero}>
          <View className={styles.detailImageWrap}>
            <ContentCoverImage
              src={detail.coverImage}
              fallbackText={MODULE_EMOJI[detail.module]}
              imageClassName={styles.detailImage}
              wrapClassName={styles.detailEmoji}
              mode='aspectFit'
            />
          </View>
        </View>
        <ScrollView className={styles.detailScroll} scrollY enhanced showScrollbar={false}>
          {previewMode ? (
            <View className={styles.previewBanner}>
              <Text className={styles.previewBannerText}>
                预习内容，宝宝出生并满周龄后可加入「我的计划」。
              </Text>
            </View>
          ) : null}
          <View className={styles.detailHeader}>
            <Text className={styles.detailTitle}>{detail.title}</Text>
            <Text className={styles.modulePill}>{detail.moduleLabel}</Text>
          </View>
          {detail.videoUrl ? (
            <Video
              className={styles.detailVideo}
              src={detail.videoUrl}
              controls
              showCenterPlayBtn
              objectFit='contain'
            />
          ) : null}
          {detail.galleryImages?.length ? (
            <View className={styles.galleryRow}>
              {detail.galleryImages.map((url) => (
                <MediaImage
                  key={url}
                  className={styles.galleryImage}
                  src={url}
                  mode='aspectFit'
                />
              ))}
            </View>
          ) : null}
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
          {detail.safetyTips?.length
            ? detail.safetyTips.map((tip) => (
                <Text key={tip} className={styles.safeTip}>
                  安全提示：{tip}
                </Text>
              ))
            : null}
          {detail.tips ? <Text className={styles.safeTip}>注意事项：{detail.tips}</Text> : null}
          {detail.sourceName || detail.source ? (
            <Text className={styles.sourceText}>
              来源：{detail.sourceName ?? detail.source}
            </Text>
          ) : null}
        </ScrollView>
        <View className={styles.detailClose} onClick={onClose}>
          <Text>关闭</Text>
        </View>
      </View>
    </View>
  )
}
