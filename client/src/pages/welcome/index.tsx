import type { BaseEventOrig } from '@tarojs/components'
import { Button, Image, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useMemo, useRef, useState } from 'react'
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

/** 微信宿主（仅小程序端存在），用于打开隐私指引全文 */
type WxHost = {
  openPrivacyContract?: (opts: {
    success?: () => void
    fail?: (e: { errMsg?: string }) => void
  }) => void
}

function getWxHost(): WxHost | undefined {
  return (globalThis as unknown as { wx?: WxHost }).wx
}

function compareSdkVersion(version: string, minimum: string): number {
  const pa = version.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = minimum.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < 3; i++) {
    const x = pa[i] ?? 0
    const y = pb[i] ?? 0
    if (x !== y) {
      return x > y ? 1 : -1
    }
  }
  return 0
}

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

/** 获取手机号授权事件 detail（与 Taro ButtonProps 对齐，避免裸 any） */
type GetPhoneNumberDetail = {
  errMsg: string
  encryptedData?: string
  iv?: string
}

/**
 * 欢迎页：业务协议勾选 + 微信隐私授权（基础库 2.32.3+ 与手机号按钮耦合）+ 手机号一键登录 + 游客模式。
 * getPhoneNumber 须用原生 button，子节点仅 Text，避免部分基础库不弹授权框。
 */
export default function WelcomePage() {
  const isWeapp = process.env.TARO_ENV === 'weapp'

  const { loginWithWeChat, enterGuestMode } = useAppContext()
  const [loginLoading, setLoginLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [legalSheet, setLegalSheet] = useState<LegalSheetType>(null)
  const busyRef = useRef(false)

  /** 基础库 ≥2.32.3 支持 open-type 与隐私同意耦合，否则单独 getPhoneNumber 易被隐私未授权直接 fail */
  const phoneButtonOpenType = useMemo(() => {
    if (!isWeapp) {
      return 'getPhoneNumber' as const
    }
    try {
      const { SDKVersion = '0.0.0' } = Taro.getSystemInfoSync()
      return compareSdkVersion(SDKVersion, '2.32.3') >= 0
        ? ('getPhoneNumber|agreePrivacyAuthorization' as const)
        : ('getPhoneNumber' as const)
    } catch {
      return 'getPhoneNumber' as const
    }
  }, [isWeapp])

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

  /** 打开微信官方《小程序用户隐私保护指引》全文 */
  const openWeChatPrivacyContract = useCallback(() => {
    const wxh = getWxHost()
    if (!wxh?.openPrivacyContract) {
      void Taro.showToast({
        title: '请升级微信客户端后重试',
        icon: 'none',
      })
      return
    }
    wxh.openPrivacyContract({
      fail: (e) => {
        console.error('[openPrivacyContract]', e?.errMsg ?? e)
        void Taro.showToast({
          title: '暂时无法打开隐私指引',
          icon: 'none',
        })
      },
    })
  }, [])

  /** 未勾选业务协议时：不挂载 getPhoneNumber，仅提示 */
  const handleRequireAgreement = useCallback(() => {
    void Taro.showToast({
      title: '请先阅读并同意隐私协议',
      icon: 'none',
    })
  }, [])

  const toastForGetPhoneErrMsg = useCallback((errMsg: string) => {
    const msg = errMsg ?? ''
    const lower = msg.toLowerCase()
    if (lower.includes('privacy')) {
      void Taro.showToast({
        title: '请先同意隐私协议',
        icon: 'none',
      })
      return
    }
    if (msg === 'getPhoneNumber:fail user deny') {
      void Taro.showToast({
        title: '需要授权手机号才能提供个性化服务哦',
        icon: 'none',
      })
      return
    }
    void Taro.showToast({
      title: '当前环境暂不支持手机号登录，请在真机上测试',
      icon: 'none',
    })
  }, [])

  const handleAgreePrivacyAuthorization = useCallback(
    (_e: BaseEventOrig) => {
      console.error('[agreePrivacyAuthorization] detail:', _e.detail)
    },
    [],
  )

  /**
   * 微信要求：用户同意 getPhoneNumber 后立刻 Taro.login 取 code，再调后端；
   * 若提前 login，session_key 与加密数据不一致会导致解密失败。
   */
  const handleGetPhoneNumber = useCallback(
    async (e: BaseEventOrig<GetPhoneNumberDetail>) => {
      if (busyRef.current || loginLoading) {
        return
      }

      console.error(
        '[getPhoneNumber] raw detail:',
        JSON.stringify(e.detail ?? {}),
      )

      const { errMsg, encryptedData, iv } = e.detail
      if (errMsg !== 'getPhoneNumber:ok') {
        toastForGetPhoneErrMsg(errMsg)
        return
      }
      if (!encryptedData || !iv) {
        void Taro.showToast({
          title: '未能获取手机号加密数据，请重试',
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

        await loginWithWeChat({ code, encryptedData, iv })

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
    },
    [loginLoading, loginWithWeChat, toastForGetPhoneErrMsg],
  )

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
                {agreedToTerms ? (
                  <Button
                    plain
                    className={`${styles.loginPhoneBtn} ${
                      loginLoading ? styles.loginTriggerDisabled : ''
                    }`}
                    hoverClass={styles.loginTriggerHover}
                    hoverStayTime={100}
                    openType={phoneButtonOpenType}
                    disabled={loginLoading}
                    onAgreePrivacyAuthorization={
                      phoneButtonOpenType ===
                      'getPhoneNumber|agreePrivacyAuthorization'
                        ? handleAgreePrivacyAuthorization
                        : undefined
                    }
                    onGetPhoneNumber={handleGetPhoneNumber}
                  >
                    <Text className={styles.loginBtnText}>微信一键登录</Text>
                  </Button>
                ) : (
                  <View
                    className={`${styles.loginTrigger} ${styles.loginTriggerDisabled}`}
                    onClick={handleRequireAgreement}
                    hoverClass={styles.loginTriggerHover}
                    hoverStayTime={100}
                  >
                    <View className={styles.loginBtnInner}>
                      <Text className={styles.loginBtnText}>微信一键登录</Text>
                    </View>
                  </View>
                )}
              </View>

              <View className={styles.skipRow} onClick={handleSkipGuest}>
                <Text className={styles.skipText}>暂不登录</Text>
                <Text className={styles.skipArrow}>{'>'}</Text>
              </View>
            </View>
            <View className={styles.agreeAboveLogin}>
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
                {/* {isWeapp ? (
                  <View className={styles.wechatPrivacyHintWrap}>
                    <Text className={styles.wechatPrivacyHint}>
                      使用手机号登录前，微信将要求您确认
                      <Text
                        className={styles.agreeLink}
                        onClick={openWeChatPrivacyContract}
                      >
                        《小程序用户隐私保护指引》
                      </Text>
                      。基础库 2.32.3+ 下，点击「微信一键登录」将依次完成隐私授权与手机号授权。
                    </Text>
                  </View>
                ) : null} */}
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
