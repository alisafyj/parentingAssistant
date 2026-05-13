import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Button } from '@nutui/nutui-react-taro'
import { useCallback, useRef, useState } from 'react'
import { useAppContext } from '../../context/AppContext'
import { ApiBusinessError } from '../../types/api'
import iconData from '../../assets/login/icon_data.png'
import iconReminder from '../../assets/login/icon_reminder.png'
import iconSync from '../../assets/login/icon_sync.png'
import iconWechat from '../../assets/login/icon_wechat.png'
import { readAuthSnapshot } from '../../utils/token-sync'
import styles from './index.module.scss'

/**
 * 微信 getPhoneNumber 回调 detail（与 Taro/微信文档一致）
 * @see https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/getPhoneNumber.html
 */
interface GetPhoneNumberDetail {
  errMsg?: string
  encryptedData?: string
  iv?: string
}

const VALUE_ITEMS = [
  {
    key: 'sync',
    title: '与宝宝当前周龄同步',
    subtitle: '内容精准推送',
    iconClass: styles.iconPink,
    iconSrc: iconSync,
  },
  {
    key: 'growth',
    title: '记录生长曲线',
    subtitle: '数据安全云同步',
    iconClass: styles.iconBlue,
    iconSrc: iconData,
  },
  {
    key: 'remind',
    title: '订阅疫苗、儿保等',
    subtitle: '重要提醒',
    iconClass: styles.iconYellow,
    iconSrc: iconReminder,
  },
] as const

/** 欢迎页即登录价值传递页（微信授权 + 游客入口） */
export default function WelcomePage() {
  const { loginWithWeChat, enterGuestMode } = useAppContext()
  const [loginLoading, setLoginLoading] = useState(false)
  const busyRef = useRef(false)

  const handleGetPhoneNumber = useCallback(
    async (e: { detail: GetPhoneNumberDetail }) => {
      if (busyRef.current || loginLoading) {
        return
      }

      const { errMsg, encryptedData, iv } = e.detail ?? {}

      if (errMsg !== 'getPhoneNumber:ok') {
        void Taro.showToast({
          title: '需要授权手机号才能提供个性化服务',
          icon: 'none',
        })
        return
      }

      if (!encryptedData || !iv) {
        void Taro.showToast({
          title: '授权数据异常，请重试',
          icon: 'none',
        })
        return
      }

      busyRef.current = true
      setLoginLoading(true)
      void Taro.showLoading({ title: '登录中…', mask: true })

      try {
        const loginRes = await Taro.login()
        const code = loginRes.code
        if (!code) {
          throw new Error('获取登录凭证失败')
        }

        await loginWithWeChat({
          code,
          encryptedData,
          iv,
        })

        void Taro.hideLoading()
        setLoginLoading(false)
        busyRef.current = false

        const baby = readAuthSnapshot().currentBaby
        if (baby?.id) {
          await Taro.reLaunch({ url: '/pages/index/index' })
        } else {
          await Taro.reLaunch({ url: '/pages/baby/create/index' })
        }
      } catch (err) {
        void Taro.hideLoading()
        setLoginLoading(false)
        busyRef.current = false
        if (!(err instanceof ApiBusinessError)) {
          void Taro.showToast({
            title: '登录失败，请重试',
            icon: 'none',
          })
        }
      }
    },
    [loginLoading, loginWithWeChat],
  )

  const handleSkipGuest = useCallback(() => {
    if (loginLoading || busyRef.current) {
      return
    }
    enterGuestMode()
    void Taro.reLaunch({ url: '/pages/index/index' })
  }, [enterGuestMode, loginLoading])

  return (
    <View className={styles.page}>
      <View className={styles.sheet}>
        <View className={styles.sheetInner}>
          <View className={styles.valueList}>
            {VALUE_ITEMS.map((item) => (
              <View key={item.key} className={styles.valueRow}>
                <View className={`${styles.iconCircle} ${item.iconClass}`}>
                  <Image
                    className={styles.valueIconImg}
                    src={item.iconSrc}
                    mode='aspectFit'
                  />
                </View>
                <View className={styles.valueTexts}>
                  <Text className={styles.valueTitle}>{item.title}</Text>
                  <Text className={styles.valueSubtitle}>{item.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>

          <View className={styles.actionBlock}>
            <View className={styles.loginBtnWrap}>
              <Button
                type='primary'
                fill='solid'
                color='#F17C7C'
                size='large'
                openType='getPhoneNumber'
                onGetPhoneNumber={handleGetPhoneNumber}
                loading={loginLoading}
                disabled={loginLoading}
              >
                <View className={styles.loginBtnInner}>
                  {!loginLoading ? (
                    <Image
                      className={styles.loginWechatIcon}
                      src={iconWechat}
                      mode='aspectFit'
                    />
                  ) : null}
                  <Text className={styles.loginBtnText}>微信一键登录</Text>
                </View>
              </Button>
            </View>

            <View className={styles.skipRow} onClick={handleSkipGuest}>
              <Text className={styles.skipText}>暂不登录</Text>
              <Text className={styles.skipArrow}>{'>'}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  )
}
