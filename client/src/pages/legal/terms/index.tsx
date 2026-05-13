import { ScrollView, Text, View } from '@tarojs/components'
import { LEGAL_META, USER_AGREEMENT_CLAUSES } from '../../../constants/legal-documents'
import styles from './index.module.scss'

export default function UserTermsPage() {
  return (
    <ScrollView className={styles.scroll} scrollY>
      <View className={styles.header}>
        <Text className={styles.title}>用户协议</Text>
        <Text className={styles.meta}>
          更新日期：{LEGAL_META.updateDateTerms}
        </Text>
      </View>
      {USER_AGREEMENT_CLAUSES.map((sec) => (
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
  )
}
