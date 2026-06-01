/**
 * 创建入口模式选择：先选已出生/孕期，再进入对应建档流程。
 */
import { Text, View } from '@tarojs/components'
import { MediaImage } from '../../../../components/base/MediaImage'
import type { BabyProfileMode } from '../../../../api/baby'
import { CREATE_ASSETS } from '../constants'
import styles from '../index.module.scss'

export interface ModeEntrySelectorProps {
  onSelectMode: (mode: BabyProfileMode) => void
}

export function ModeEntrySelector({ onSelectMode }: ModeEntrySelectorProps) {
  return (
    <View className={styles.modeEntryWrap}>
      <View className={styles.modeEntryHero}>
        <Text className={styles.modeEntryKicker}>欢迎来到小周育儿</Text>
        <Text className={styles.modeEntryTitle}>先选择当前阶段</Text>
        <Text className={styles.modeEntrySubtitle}>
          我们会按你选择的阶段，给出更贴合的创建流程与首页内容。
        </Text>
      </View>

      <View className={styles.modeCardList}>
        <View
          className={styles.modeCardBorn}
          hoverClass={styles.modeCardBornPress}
          hoverStayTime={80}
          onClick={() => onSelectMode('born')}
        >
          <View className={styles.modeCardGlowBorn} />
          <View className={styles.modeCardHeader}>
            <View className={styles.modeCardBadgeBorn}>
              <Text>已出生</Text>
            </View>
            <MediaImage
              className={styles.modeCardIcon}
              src={CREATE_ASSETS.boy}
              mode='aspectFit'
            />
          </View>
          <Text className={styles.modeCardTitle}>宝宝已经出生啦</Text>
          <Text className={styles.modeCardDesc}>
            继续完善宝宝生日、喂养方式等信息，马上开启周龄陪伴。
          </Text>
          <View className={styles.modeCardCtaBorn}>
            <Text>进入出生后建档</Text>
          </View>
        </View>

        <View
          className={styles.modeCardDue}
          hoverClass={styles.modeCardDuePress}
          hoverStayTime={80}
          onClick={() => onSelectMode('due')}
        >
          <View className={styles.modeCardGlowDue} />
          <View className={styles.modeCardHeader}>
            <View className={styles.modeCardBadgeDue}>
              <Text>孕期</Text>
            </View>
            <MediaImage
              className={styles.modeCardIcon}
              src={CREATE_ASSETS.girl}
              mode='aspectFit'
            />
          </View>
          <Text className={styles.modeCardTitle}>还在孕期，按预产期陪伴</Text>
          <Text className={styles.modeCardDesc}>
            预产期一步完成建档，马上获取孕周变化、待产准备与温馨提醒。
          </Text>
          <View className={styles.modeCardCtaDue}>
            <Text>进入孕期建档</Text>
          </View>
        </View>
      </View>

      <Text className={styles.modeEntryHint}>
        后续可在档案编辑页随时更新阶段信息。
      </Text>
    </View>
  )
}
