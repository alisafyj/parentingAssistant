/**
 * 隐私政策全文页。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import { LEGAL_META, PRIVACY_CLAUSES } from '../../../constants/legal-documents'
import styles from './index.module.scss'

export default function PrivacyPolicyPage() {
  return (
    <View className={styles.page}>
      <SubPageNavHeader title='隐私政策' />
      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.docHeader}>
          <Text className={styles.docTitle}>隐私政策</Text>
          <Text className={styles.meta}>
            更新日期：{LEGAL_META.updateDatePrivacy}
          </Text>
        </View>
        {PRIVACY_CLAUSES.map((sec) => (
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
