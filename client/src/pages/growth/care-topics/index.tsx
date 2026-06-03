/**
 * 照护专题全列表页
 */
import { View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { CareGuidePanel } from '../components/CareGuidePanel'
import type { CareAudience } from '../../../api/care'
import styles from './index.module.scss'

function parseAudience(value?: string): CareAudience {
  return value === 'maternal' ? 'maternal' : 'baby'
}

function parseOptionalInt(value?: string): number | undefined {
  if (!value) {
    return undefined
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

export default function CareTopicsPage() {
  const router = useRouter()
  const audience = parseAudience(router.params.audience)
  const babyId = router.params.babyId
  const weekNumber = parseOptionalInt(router.params.weekNumber)
  const pregnancyWeek = parseOptionalInt(router.params.pregnancyWeek)

  return (
    <View className={styles.page}>
      <View className={styles.body}>
        <CareGuidePanel
          variant="full"
          audience={audience}
          babyId={babyId}
          weekNumber={weekNumber}
          pregnancyWeek={pregnancyWeek}
        />
      </View>
    </View>
  )
}
