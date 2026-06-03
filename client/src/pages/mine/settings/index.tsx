/**
 * 设置：提醒、皮肤、法务与缓存（见 docs/mine-settings-prd.md）
 */
import { ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback } from 'react'
import { SubPageNavHeader } from '../../../components/business/SubPageNavHeader'
import { useAppContext } from '../../../context/AppContext'
import { clearNonAuthLocalCache } from '../../../utils/clear-local-cache'
import { FONT_SCALE_CLASS_MAP } from '../../../utils/font-scale'
import styles from './index.module.scss'

interface SettingsRowProps {
  title: string
  danger?: boolean
  onClick: () => void
}

function SettingsRow({ title, danger = false, onClick }: SettingsRowProps) {
  return (
    <View
      className={`${styles.row} ${danger ? styles.rowDanger : ''}`}
      onClick={onClick}
    >
      <Text className={styles.rowTitle}>{title}</Text>
      {!danger ? <Text className={styles.chevron}>›</Text> : null}
    </View>
  )
}

export default function MineSettingsPage() {
  const { fontScale } = useAppContext()

  const openReminders = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/mine/reminders/index' })
  }, [])

  const openSkin = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/mine/skin/index' })
  }, [])

  const openTerms = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/legal/terms/index' })
  }, [])

  const openPrivacy = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/legal/privacy/index' })
  }, [])

  const openDisclaimer = useCallback(() => {
    void Taro.navigateTo({ url: '/pages/legal/disclaimer/index' })
  }, [])

  const handleClearCache = useCallback(() => {
    void Taro.showModal({
      title: '清除本地缓存',
      content: '将清除周计划、健康日程等本地缓存，不会退出登录，也不会删除宝宝档案。',
      confirmText: '清除',
      success: (res) => {
        if (res.confirm) {
          clearNonAuthLocalCache()
          void Taro.showToast({ title: '已清除', icon: 'success' })
        }
      },
    })
  }, [])

  return (
    <View className={`${styles.page} ${FONT_SCALE_CLASS_MAP[fontScale]}`}>
      <SubPageNavHeader title='设置' />
      <ScrollView className={styles.scroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.card}>
          <SettingsRow title='提醒管理' onClick={openReminders} />
          <SettingsRow title='皮肤与模式' onClick={openSkin} />
        </View>

        <View className={styles.card}>
          <SettingsRow title='用户协议' onClick={openTerms} />
          <SettingsRow title='隐私政策' onClick={openPrivacy} />
          <SettingsRow title='免责声明' onClick={openDisclaimer} />
        </View>

        <View className={styles.card}>
          <SettingsRow title='清除本地缓存' danger onClick={handleClearCache} />
        </View>

        <Text className={styles.intro}>
          账号登录与宝宝档案由微信授权与云端同步管理；注销账户请返回「我的」底部操作。
        </Text>
      </ScrollView>
    </View>
  )
}
