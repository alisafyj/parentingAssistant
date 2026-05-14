import type { BaseEventOrig } from '@tarojs/components'
import { Button, Image, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LEGAL_META,
  PRIVACY_CLAUSES,
  USER_AGREEMENT_CLAUSES,
  type LegalClause,
} from '../../constants/legal-documents'
import { useAppContext } from '../../context/AppContext'
import { readAuthSnapshot } from '../../utils/token-sync'
import styles from './index.module.scss'

/** 小程序根目录静态资源，构建时 copy 至 dist/assets/login（勿 import png，避免打进 js） */
const LOGIN_IMG = '/assets/login'

function loginPng(file: string): string {
  return `${LOGIN_IMG}/${file}`
}

const VALUE_ITEMS = [
  {
    key: 'sync',
    title: '与宝宝当前周龄同步',
    subtitle: '内容精准推送',
    iconClass: styles.iconPink,
    iconSrc: loginPng('icon_sync.png'),
  },
  {
    key: 'growth',
    title: '记录生长曲线',
    subtitle: '数据安全云同步',
    iconClass: styles.iconBlue,
    iconSrc: loginPng('icon_data.png'),
  },
  {
    key: 'remind',
    title: '订阅疫苗、儿保等',
    subtitle: '重要提醒',
    iconClass: styles.iconYellow,
    iconSrc: loginPng('icon_reminder.png'),
  },
] as const

type LegalSheetType = 'privacy' | 'terms' | null

/** 微信宿主：getPrivacySetting（手机号能力前置检测） */
type WxHost = {
  getPrivacySetting?: (opts: {
    success?: (r: { needAuthorization: boolean; errMsg?: string }) => void
    fail?: (e: { errMsg?: string }) => void
  }) => void
}

function getWxHost(): WxHost | undefined {
  return (globalThis as unknown as { wx?: WxHost }).wx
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
  errno?: number
  encryptedData?: string
  iv?: string
}

/**
 * 欢迎页：业务协议勾选 → 微信隐私同意（如需）→ 手机号一键登录 + 游客。
 * 真机上耦合 open-type 可能未先完成隐私授权，故拆成独立「隐私同意」按钮再调 getPhoneNumber。
 */
export default function WelcomePage() {
  const isWeapp = process.env.TARO_ENV === 'weapp'

  const { loginWithWeChat, enterGuestMode } = useAppContext()
  const [loginLoading, setLoginLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [legalSheet, setLegalSheet] = useState<LegalSheetType>(null)
  /** 是否已调用 getPrivacySetting 得到结果（避免首屏闪错按钮） */
  const [wxPrivacyChecked, setWxPrivacyChecked] = useState(!isWeapp)
  /** 是否已满足微信侧隐私授权 */
  const [wxPrivacyReady, setWxPrivacyReady] = useState(!isWeapp)
  const busyRef = useRef(false)

  useEffect(() => {
    if (!isWeapp) {
      setWxPrivacyChecked(true)
      setWxPrivacyReady(true)
      return
    }
    const wxh = getWxHost()
    if (!wxh?.getPrivacySetting) {
      setWxPrivacyChecked(true)
      setWxPrivacyReady(true)
      return
    }
    wxh.getPrivacySetting({
      success: (res) => {
        setWxPrivacyReady(!res.needAuthorization)
        setWxPrivacyChecked(true)
      },
      fail: (e) => {
        console.error('[getPrivacySetting]', e?.errMsg ?? e)
        setWxPrivacyReady(true)
        setWxPrivacyChecked(true)
      },
    })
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

  /** 未勾选业务协议时：不挂载 getPhoneNumber，仅提示 */
  const handleRequireAgreement = useCallback(() => {
    void Taro.showToast({
      title: '请先阅读并同意隐私协议',
      icon: 'none',
    })
  }, [])

  const toastForGetPhoneFailure = useCallback(
    (detail: GetPhoneNumberDetail) => {
      const msg = detail.errMsg ?? ''
      const lower = msg.toLowerCase()
      const errno = detail.errno

      /**
       * 公众平台未在「用户隐私保护指引」中声明手机号等 API 范围（与 getPhoneNumber 一致）。
       * @see https://developers.weixin.qq.com/miniprogram/dev/framework/user-privacy/
       */
      if (
        errno === 112 
        ||
        lower.includes('api scope is not declared') ||
        lower.includes('not declared in the privacy agreement')
      ) {
        void Taro.showModal({
          title: '需在后台声明手机号',
          showCancel: false,
          confirmText: '知道了',
        })
        return
      }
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
    },
    [],
  )

  const handleAgreePrivacyAuthorization = useCallback(
    (e: BaseEventOrig) => {
      console.error('[agreePrivacyAuthorization] detail:', e.detail)
      setWxPrivacyReady(true)
      void Taro.showToast({
        title: '请继续点击「微信一键登录」',
        icon: 'none',
      })
    },
    [],
  )

  /**
   * 微信要求：用户同意 getPhoneNumber 后立刻 Taro.login 取 code，再调后端；
   * 若提前 login，session_key 与加密数据不一致会导致解密失败。
   */
  const handleGetPhoneNumber = useCallback(
    async (e: BaseEventOrig<GetPhoneNumberDetail>) => {
      console.log('handleGetPhoneNumber', e)
      if (busyRef.current || loginLoading) {
        return
      }

      console.error(
        '[getPhoneNumber] raw detail:',
        JSON.stringify(e.detail ?? {}),
      )

      const { errMsg, encryptedData, iv } = e.detail
      if (errMsg !== 'getPhoneNumber:ok') {
        toastForGetPhoneFailure(e.detail as GetPhoneNumberDetail)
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
    [loginLoading, loginWithWeChat, toastForGetPhoneFailure],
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
      <Image
        className={styles.heroBg}
        src={loginPng('welcome-hero-bg.png')}
        mode='aspectFill'
      />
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
              </View>

              <View className={styles.loginBtnWrap}>
                {agreedToTerms ? (
                  isWeapp && !wxPrivacyChecked ? (
                    <View className={styles.loginPrivacyLoading}>
                      <Text className={styles.loginPrivacyLoadingText}>
                        正在检查隐私授权状态…
                      </Text>
                    </View>
                  ) : isWeapp && !wxPrivacyReady ? (
                    <Button
                      plain
                      className={styles.wxPrivacyAgreeBtn}
                      hoverClass={styles.loginTriggerHover}
                      hoverStayTime={100}
                      openType='agreePrivacyAuthorization'
                      onAgreePrivacyAuthorization={
                        handleAgreePrivacyAuthorization
                      }
                    >
                      <Text className={styles.wxPrivacyAgreeBtnText}>
                        同意《小程序用户隐私保护指引》
                      </Text>
                    </Button>
                  ) : (
                    <Button
                      plain
                      className={`${styles.loginPhoneBtn} ${
                        loginLoading ? styles.loginTriggerDisabled : ''
                      }`}
                      hoverClass={styles.loginTriggerHover}
                      hoverStayTime={100}
                      openType='getPhoneNumber'
                      disabled={loginLoading}
                      onGetPhoneNumber={handleGetPhoneNumber}
                    >
                      <Text className={styles.loginBtnText}>微信一键登录</Text>
                    </Button>
                  )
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
