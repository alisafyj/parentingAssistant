/**
 * 欢迎页法律条款正文
 */
import { Text, View } from '@tarojs/components'
import type { LegalClause } from '../../../constants/legal-documents'
import styles from '../index.module.scss'

export interface LegalBodyProps {
  clauses: LegalClause[]
}

export function LegalBody({ clauses }: LegalBodyProps) {
  return (
    <View className={styles.legalBody}>
      {clauses.map((sec) => (
        <View key={sec.title} className={styles.legalSection}>
          <Text className={styles.legalSectionTitle}>{sec.title}</Text>
          {sec.paragraphs.map((p, i) => (
            <Text key={`${sec.title}-${i}`} className={styles.legalParagraph}>
              {p}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}
