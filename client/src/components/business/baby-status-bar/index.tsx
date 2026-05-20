/**
 * 业务组件：各主模块顶部统一的宝宝状态条
 */
import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import {
  BABY_STATUS_BAR_CLASS,
  BABY_STATUS_BAR_DEFAULT_BG,
  BABY_STATUS_GENDER_ICON,
} from './constants'
import type { BabyStatusBarProps } from './types'

function getStatusBarHeight(): number {
  try {
    return Taro.getSystemInfoSync().statusBarHeight ?? 0
  } catch {
    return 0
  }
}

export function BabyStatusBar({
  name,
  ageLabel,
  daysSinceBirth,
  gender = 'undisclosed',
  backgroundSrc = BABY_STATUS_BAR_DEFAULT_BG,
  onClick,
}: BabyStatusBarProps) {
  const statusBarHeight = useMemo(getStatusBarHeight, [])
  const genderIcon = BABY_STATUS_GENDER_ICON[gender]
  const S = BABY_STATUS_BAR_CLASS

  return (
    <View
      className={S.hero}
      style={{ paddingTop: `${statusBarHeight + 18}px` }}
      onClick={onClick}
    >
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

export type { BabyStatusBarProps } from './types'
