import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useRef, useState } from 'react'
import {
  LEGAL_META,
  PRIVACY_CLAUSES,
  USER_AGREEMENT_CLAUSES,
  type LegalClause,
} from '../../constants/legal-documents'
import { useAppContext } from '../../context/AppContext'
import iconData from '../../assets/login/icon_data.png'
import iconReminder from '../../assets/login/icon_reminder.png'
import iconSync from '../../assets/login/icon_sync.png'
import iconWechat from '../../assets/login/icon_wechat.png'
import { readAuthSnapshot } from '../../utils/token-sync'
import styles from './index.module.scss'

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

type LegalSheetType = 'privacy' | 'terms' | null

function LegalBody({ clauses }: { clauses: LegalClause[] }) {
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

/** 欢迎页：协议勾选 + 微信 code 登录（不拉取手机号授权） */
export default function WelcomePage() {
  const { loginWithWeChat, enterGuestMode } = useAppContext()
  const [loginLoading, setLoginLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [legalSheet, setLegalSheet] = useState<LegalSheetType>(null)
  const busyRef = useRef(false)

  const openPrivacy = useCallback(() => {
    setLegalSheet('privacy')
  }, [])

  const openTerms = useCallback(() => {
    setLegalSheet('terms')
  }, [])

  const closeLegal = useCallback(() => {
    setLegalSheet(null)
  }, [])

  const toggleAgree = useCallback(() => {
    setAgreedToTerms((v) => !v)
  }, [])

  const handleWeChatLogin = useCallback(async () => {
    if (busyRef.current || loginLoading) {
      return
    }

    if (!agreedToTerms) {
      void Taro.showToast({
        title: '请先阅读并勾选《隐私政策》与《用户协议》',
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

      await loginWithWeChat({ code })

      const baby = readAuthSnapshot().currentBaby
      if (baby?.id) {
        await Taro.reLaunch({ url: '/pages/index/index' })
      } else {
        await Taro.reLaunch({ url: '/pages/baby/create/index' })
      }
    } catch {
      /* 业务/网络错误由 request 拦截器统一 Toast */
    } finally {
      void Taro.hideLoading()
      setLoginLoading(false)
      busyRef.current = false
    }
  }, [agreedToTerms, loginLoading, loginWithWeChat])

  const handleSkipGuest = useCallback(() => {
    if (loginLoading || busyRef.current) {
      return
    }
    enterGuestMode()
    void Taro.reLaunch({ url: '/pages/index/index' })
  }, [enterGuestMode, loginLoading])

  const privacySheet = legalSheet === 'privacy'
  const legalTitle = privacySheet ? '隐私政策' : '用户协议'
  const legalSub = `更新日期：${
    privacySheet ? LEGAL_META.updateDatePrivacy : LEGAL_META.updateDateTerms
  }`
  const legalClauses = privacySheet ? PRIVACY_CLAUSES : USER_AGREEMENT_CLAUSES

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
            <View className={styles.actionMain}>
              <View className={styles.loginBtnWrap}>
                <View
                  className={`${styles.loginTrigger} ${
                    !agreedToTerms || loginLoading
                      ? styles.loginTriggerDisabled
                      : ''
                  }`}
                  onClick={handleWeChatLogin}
                  hoverClass={styles.loginTriggerHover}
                  hoverStayTime={100}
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
                </View>
              </View>

              <View className={styles.skipRow} onClick={handleSkipGuest}>
                <Text className={styles.skipText}>暂不登录</Text>
                <Text className={styles.skipArrow}>{'>'}</Text>
              </View>
            </View>

            <View className={styles.agreeFooter}>
              <View className={styles.agreeRow}>
                <View
                  className={styles.checkHit}
                  onClick={toggleAgree}
                  hoverClass={styles.checkHitHover}
                  hoverStayTime={70}
                >
                  <View
                    className={`${styles.checkBox} ${agreedToTerms ? styles.checkBoxOn : ''}`}
                  >
                    {agreedToTerms ? (
                      <Text className={styles.checkMark}>✓</Text>
                    ) : null}
                  </View>
                </View>
                <View className={styles.agreeTextWrap}>
                  <Text className={styles.agreeText}>
                    <Text>我已阅读并同意</Text>
                    <Text className={styles.agreeLink} onClick={openPrivacy}>
                      《隐私政策》
                    </Text>
                    <Text>与</Text>
                    <Text className={styles.agreeLink} onClick={openTerms}>
                      《用户协议》
                    </Text>
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>

      {legalSheet ? (
        <View className={styles.legalOverlay} catchMove>
          <View
            className={styles.legalMask}
            catchMove
            onClick={closeLegal}
          />
          <View className={styles.legalPanel} catchMove>
            <View className={styles.legalHeader}>
              <View className={styles.legalHeaderText}>
                <Text className={styles.legalTitle}>{legalTitle}</Text>
                <Text className={styles.legalMeta}>{legalSub}</Text>
              </View>
              <View className={styles.legalCloseBtn} onClick={closeLegal}>
                <Text className={styles.legalCloseLabel}>关闭</Text>
              </View>
            </View>
            <ScrollView
              className={styles.legalScroll}
              scrollY
              enhanced
              showScrollbar
              bounces={false}
            >
              <LegalBody clauses={legalClauses} />
              <View className={styles.legalScrollPad} />
            </ScrollView>
          </View>
        </View>
      ) : null}
    </View>
  )
}
