/**
 * 用户协议全文页；query mode=disclaimer 时展示免责声明（兼容未重新编译的旧包）。
 */
import { ScrollView, Text, View } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { useMemo } from 'react'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import {
  DISCLAIMER_CLAUSES,
  LEGAL_META,
  USER_AGREEMENT_CLAUSES,
} from '../../../constants/legal-documents'
import styles from './index.module.scss'

export default function UserTermsPage() {
  const router = useRouter()
  const isDisclaimer = router.params.mode === 'disclaimer'

  const navTitle = isDisclaimer ? '免责声明' : '用户协议'
  const docTitle = navTitle
  const clauses = useMemo(
    () => (isDisclaimer ? DISCLAIMER_CLAUSES : USER_AGREEMENT_CLAUSES),
    [isDisclaimer],
  )

  return (
    <View className={styles.page}>
      <SubPageNavHeader title={navTitle} />
      <ScrollView className={styles.contentScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.docHeader}>
          <Text className={styles.docTitle}>{docTitle}</Text>
          <Text className={styles.meta}>
            更新日期：{LEGAL_META.updateDateTerms}
          </Text>
        </View>
        {clauses.map((sec) => (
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
