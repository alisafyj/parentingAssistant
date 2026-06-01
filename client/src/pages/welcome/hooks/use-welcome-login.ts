/**
 * 欢迎页：协议勾选、微信隐私授权、手机号登录与游客模式
 */
import type { BaseEventOrig } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAppContext } from '../../../context/AppContext'
import {
  postLoginBootstrap,
  toastBabyFallbackIfNeeded,
} from '../../../utils/post-login-bootstrap'
import { readAuthSnapshot } from '../../../utils/token-sync'

export type LegalSheetType = 'privacy' | 'terms' | null

type GetPhoneNumberDetail = {
  errMsg: string
  errno?: number
  encryptedData?: string
  iv?: string
}

type WxHost = {
  getPrivacySetting?: (opts: {
    success?: (r: { needAuthorization: boolean; errMsg?: string }) => void
    fail?: (e: { errMsg?: string }) => void
  }) => void
}

function getWxHost(): WxHost | undefined {
  return (globalThis as unknown as { wx?: WxHost }).wx
}

export function useWelcomeLogin() {
  const isWeapp = process.env.TARO_ENV === 'weapp'
  const { loginWithWeChat, enterGuestMode, setCurrentBaby } = useAppContext()
  const [loginLoading, setLoginLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [legalSheet, setLegalSheet] = useState<LegalSheetType>(null)
  const [wxPrivacyChecked, setWxPrivacyChecked] = useState(!isWeapp)
  const [wxPrivacyReady, setWxPrivacyReady] = useState(!isWeapp)
  /** 用户主动点击「微信一键登录」后才挂载 getPhoneNumber，避免页面加载/热更新触发「调用过频」 */
  const [phoneLoginArmed, setPhoneLoginArmed] = useState(false)
  const busyRef = useRef(false)
  const sessionRedirectRef = useRef(false)

  const runPostLoginBootstrap = useCallback(async (): Promise<void> => {
    const snap = readAuthSnapshot()
    void Taro.showLoading({ title: '正在加载宝宝信息…', mask: true })
    try {
      const result = await postLoginBootstrap(snap.currentBaby)
      if (result.resolved) {
        setCurrentBaby(result.resolved.state)
        toastBabyFallbackIfNeeded(result.resolved)
      }
      await Taro.reLaunch({ url: result.route })
    } finally {
      void Taro.hideLoading()
    }
  }, [setCurrentBaby])

  useDidShow(() => {
    if (busyRef.current || loginLoading || sessionRedirectRef.current) {
      return
    }
    const snap = readAuthSnapshot()
    if (snap.isGuest || !snap.accessToken) {
      return
    }
    sessionRedirectRef.current = true
    void runPostLoginBootstrap().catch(() => {
      sessionRedirectRef.current = false
    })
  })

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

  useEffect(() => {
    if (!agreedToTerms) {
      setPhoneLoginArmed(false)
    }
  }, [agreedToTerms])

  const openPrivacy = useCallback(() => setLegalSheet('privacy'), [])
  const openTerms = useCallback(() => setLegalSheet('terms'), [])
  const closeLegal = useCallback(() => setLegalSheet(null), [])
  const toggleAgree = useCallback(() => setAgreedToTerms((v) => !v), [])

  const handleRequireAgreement = useCallback(() => {
    void Taro.showToast({
      title: '请先阅读并同意隐私协议',
      icon: 'none',
    })
  }, [])

  const toastForGetPhoneFailure = useCallback((detail: GetPhoneNumberDetail) => {
    const msg = detail.errMsg ?? ''
    const lower = msg.toLowerCase()
    const errno = detail.errno

    if (
      errno === 112 ||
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
      void Taro.showToast({ title: '请先同意隐私协议', icon: 'none' })
      return
    }
    if (msg === 'getPhoneNumber:fail user deny') {
      void Taro.showToast({
        title: '需要授权手机号才能提供个性化服务哦',
        icon: 'none',
      })
      setPhoneLoginArmed(false)
      return
    }
    if (lower.includes('too frequently') || lower.includes('too often')) {
      void Taro.showToast({
        title: '操作过于频繁，请稍后再试',
        icon: 'none',
      })
      setPhoneLoginArmed(false)
      return
    }
    void Taro.showToast({
      title: '当前环境暂不支持手机号登录，请在真机上测试',
      icon: 'none',
    })
    setPhoneLoginArmed(false)
  }, [])

  const handleAgreePrivacyAuthorization = useCallback((e: BaseEventOrig) => {
    console.error('[agreePrivacyAuthorization] detail:', e.detail)
    setWxPrivacyReady(true)
    setPhoneLoginArmed(false)
    void Taro.showToast({
      title: '请继续点击「微信一键登录」',
      icon: 'none',
    })
  }, [])

  const handleArmPhoneLogin = useCallback(() => {
    if (loginLoading || busyRef.current) {
      return
    }
    if (!agreedToTerms) {
      handleRequireAgreement()
      return
    }
    if (isWeapp && !wxPrivacyReady) {
      return
    }
    setPhoneLoginArmed(true)
  }, [agreedToTerms, handleRequireAgreement, isWeapp, loginLoading, wxPrivacyReady])

  const handleGetPhoneNumber = useCallback(
    async (e: BaseEventOrig<GetPhoneNumberDetail>) => {
      if (busyRef.current || loginLoading) {
        return
      }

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
        await runPostLoginBootstrap()
      } catch {
        /* 业务/网络错误由 request 拦截器统一 Toast */
      } finally {
        void Taro.hideLoading()
        setLoginLoading(false)
        busyRef.current = false
      }
    },
    [
      loginLoading,
      loginWithWeChat,
      runPostLoginBootstrap,
      toastForGetPhoneFailure,
    ],
  )

  const handleSkipGuest = useCallback(() => {
    if (loginLoading || busyRef.current) {
      return
    }
    enterGuestMode()
    void Taro.reLaunch({ url: '/pages/index/index' })
  }, [enterGuestMode, loginLoading])

  return {
    isWeapp,
    loginLoading,
    agreedToTerms,
    legalSheet,
    wxPrivacyChecked,
    wxPrivacyReady,
    phoneLoginArmed,
    openPrivacy,
    openTerms,
    closeLegal,
    toggleAgree,
    handleRequireAgreement,
    handleAgreePrivacyAuthorization,
    handleArmPhoneLogin,
    handleGetPhoneNumber,
    handleSkipGuest,
  }
}
