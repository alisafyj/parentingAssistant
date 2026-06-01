/**
 * 免责声明（独立页）：健康科普边界与服务责任说明。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import { DISCLAIMER_CLAUSES, LEGAL_META } from '../../../constants/legal-documents'
import styles from './index.module.scss'

export default function DisclaimerPage() {
  return (
    <View className={styles.page}>
      <SubPageNavHeader title='免责声明' />
      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.docHeader}>
          <Text className={styles.docTitle}>免责声明</Text>
          <Text className={styles.meta}>
            更新日期：{LEGAL_META.updateDateTerms}
          </Text>
        </View>
        {DISCLAIMER_CLAUSES.map((sec) => (
          <View key={sec.title} className={styles.section}>
            <Text className={styles.sectionTitle}>{sec.title}</Text>
            {sec.paragraphs.map((p, i) => (
              <Text key={`${sec.title}-${i}`} className={styles.p}>
                {p}
              </Text>
            ))}
          </View>
        ))}
        <View className={styles.pad} />
      </ScrollView>
    </View>
  )
}
