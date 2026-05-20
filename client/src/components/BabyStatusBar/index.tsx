import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import type { BabyGender } from '../../api/baby'

const CREATE_ASSET_DIR = '/assets/create'
const HOME_ASSET_DIR = '/assets/home'

const GENDER_ICON: Record<BabyGender, string | null> = {
  male: `${CREATE_ASSET_DIR}/icon_boy.png`,
  female: `${CREATE_ASSET_DIR}/icon_girl.png`,
  undisclosed: null,
}

/** 全局样式类名（见 baby-status-bar.scss，由 app.scss 引入） */
const S = {
  hero: 'babyStatusBar-hero',
  heroBg: 'babyStatusBar-heroBg',
  heroContent: 'babyStatusBar-heroContent',
  babyInfo: 'babyStatusBar-babyInfo',
  genderIcon: 'babyStatusBar-genderIcon',
  babyStatus: 'babyStatusBar-babyStatus',
  birthDays: 'babyStatusBar-birthDays',
  birthDaysText: 'babyStatusBar-birthDaysText',
  birthArrow: 'babyStatusBar-birthArrow',
} as const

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
      className={S.hero}
      style={{ paddingTop: `${statusBarHeight + 18}px` }}
      onClick={onClick}
    >
      {/* 顶部背景必须用 Image：小程序 wxss 中 url() 本地路径往往无法正确加载 */}
      <Image className={S.heroBg} src={backgroundSrc} mode='aspectFill' />
      <View className={S.heroContent}>
        <View className={S.babyInfo}>
          {genderIcon ? (
            <Image className={S.genderIcon} src={genderIcon} mode='aspectFit' />
          ) : null}
          <Text className={S.babyStatus}>
            {name} · {ageLabel}
          </Text>
        </View>
        <View className={S.birthDays}>
          <Text className={S.birthDaysText}>出生第{daysSinceBirth}天</Text>
          <Text className={`${S.birthDaysText} ${S.birthArrow}`}>›</Text>
        </View>
      </View>
    </View>
  )
}
