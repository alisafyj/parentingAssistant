/**
 * 欢迎页隐私/用户协议底部弹层
 */
import { ScrollView, Text, View } from '@tarojs/components'
import type { LegalClause } from '../../../constants/legal-documents'
import styles from '../index.module.scss'
import { LegalBody } from './LegalBody'

export interface LegalSheetProps {
  title: string
  meta: string
  clauses: LegalClause[]
  onClose: () => void
}

export function LegalSheet({ title, meta, clauses, onClose }: LegalSheetProps) {
  return (
    <View className={styles.legalOverlay} catchMove>
      <View className={styles.legalMask} catchMove onClick={onClose} />
      <View className={styles.legalPanel} catchMove>
        <View className={styles.legalHeader}>
          <View className={styles.legalHeaderText}>
            <Text className={styles.legalTitle}>{title}</Text>
            <Text className={styles.legalMeta}>{meta}</Text>
          </View>
          <View className={styles.legalCloseBtn} onClick={onClose}>
            <Text className={styles.legalCloseLabel}>关闭</Text>
          </View>
        </View>
        <ScrollView
          className={styles.legalScroll}
          scrollY
          enhanced
          showScrollbar
          bounces={false}
        >
          <LegalBody clauses={clauses} />
          <View className={styles.legalScrollPad} />
        </ScrollView>
      </View>
    </View>
  )
}
