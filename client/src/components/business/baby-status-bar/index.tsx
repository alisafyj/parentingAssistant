/**
 * 业务组件：各主模块顶部统一的宝宝状态条
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo } from 'react'
import { MediaImage } from '../../base/MediaImage'
import { useMediaUrl } from '../../../hooks/use-media-url'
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
  daysSinceBirth = 0,
  profileMode = 'born',
  gender = 'undisclosed',
  backgroundSrc = BABY_STATUS_BAR_DEFAULT_BG,
  statusActionLabel,
  onStatusActionClick,
  onBirthDaysClick,
}: BabyStatusBarProps) {
  const statusBarHeight = useMemo(getStatusBarHeight, [])
  const genderIcon = BABY_STATUS_GENDER_ICON[gender]
  const resolvedBg = useMediaUrl(backgroundSrc)
  const resolvedGenderIcon = useMediaUrl(genderIcon)
  const S = BABY_STATUS_BAR_CLASS

  return (
    <View className={S.hero} style={{ paddingTop: `${statusBarHeight + 18}px` }}>
      <MediaImage className={S.heroBg} src={resolvedBg} mode='aspectFill' />
      <View className={S.heroContent}>
        <View className={S.babyInfo}>
          {resolvedGenderIcon ? (
            <MediaImage className={S.genderIcon} src={resolvedGenderIcon} mode='aspectFit' />
          ) : null}
          <Text className={S.babyStatus}>
            {name} · {ageLabel}
          </Text>
        </View>
        {profileMode === 'due' ? (
          <View
            className={S.birthDays}
            onClick={onStatusActionClick ?? onBirthDaysClick}
            hoverClass={
              onStatusActionClick || onBirthDaysClick ? S.birthDaysActive : undefined
            }
          >
            <Text className={S.birthDaysText}>
              {statusActionLabel ?? '待产包 ›'}
            </Text>
          </View>
        ) : (
          <View
            className={S.birthDays}
            onClick={onBirthDaysClick}
            hoverClass={onBirthDaysClick ? S.birthDaysActive : undefined}
          >
            <Text className={S.birthDaysText}>出生第{daysSinceBirth}天</Text>
            <Text className={`${S.birthDaysText} ${S.birthArrow}`}>›</Text>
          </View>
        )}
      </View>
    </View>
  )
}

export type { BabyStatusBarProps } from './types'
