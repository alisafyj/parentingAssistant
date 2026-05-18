import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import type { BabyGender } from '../../api/baby'
import styles from './index.module.scss'

const CREATE_ASSET_DIR = '/assets/create'
const HOME_ASSET_DIR = '/assets/home'

const GENDER_ICON: Record<BabyGender, string | null> = {
  male: `${CREATE_ASSET_DIR}/icon_boy.png`,
  female: `${CREATE_ASSET_DIR}/icon_girl.png`,
  undisclosed: null,
}

function getStatusBarHeight(): number {
  try {
    return Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    return 0
  }
}

interface BabyStatusBarProps {
  name: string
  ageLabel: string
  daysSinceBirth: number
  gender?: BabyGender
  backgroundSrc?: string
  onClick?: () => void
}

/** 通用宝宝状态条：各主模块顶部统一复用 */
export function BabyStatusBar({
  name,
  ageLabel,
  daysSinceBirth,
  gender = 'undisclosed',
  backgroundSrc = `${HOME_ASSET_DIR}/home_top_bg.png`,
  onClick,
}: BabyStatusBarProps) {
  const statusBarHeight = useMemo(getStatusBarHeight, [])
  const genderIcon = GENDER_ICON[gender]

  return (
    <View
      className={styles.hero}
      style={{ paddingTop: `${statusBarHeight + 18}px` }}
      onClick={onClick}
    >
      {/* 顶部背景必须用 Image：小程序 wxss 中 url() 本地路径往往无法正确加载，且易触发大图内联/体积问题 */}
      <Image
        className={styles.heroBg}
        src={backgroundSrc}
        mode='aspectFill'
      />
      <View className={styles.heroContent}>
        <View className={styles.babyInfo}>
          {genderIcon ? (
            <Image className={styles.genderIcon} src={genderIcon} mode='aspectFit' />
          ) : null}
          <Text className={styles.babyStatus}>
            {name} · {ageLabel}
          </Text>
        </View>
        <View className={styles.birthDays}>
          <Text>出生第{daysSinceBirth}天</Text>
          <Text className={styles.birthArrow}>›</Text>
        </View>
      </View>
    </View>
  )
}
