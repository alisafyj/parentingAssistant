/**
 * 欢迎页：协议勾选 → 隐私授权 → 手机号登录 / 游客
 */
import { Button, Text, View } from '@tarojs/components'
import { MediaImage } from '../../components/base/MediaImage'
import {
  LEGAL_META,
  PRIVACY_CLAUSES,
  USER_AGREEMENT_CLAUSES,
} from '../../constants/legal-documents'
import { LegalSheet } from './components/LegalSheet'
import { loginPng, WELCOME_VALUE_ITEMS } from './constants'
import { useWelcomeLogin } from './hooks/use-welcome-login'
import styles from './index.module.scss'

export default function WelcomePage() {
  const login = useWelcomeLogin()

  const privacySheet = login.legalSheet === 'privacy'
  const legalTitle = privacySheet ? '隐私政策' : '用户协议'
  const legalSub = `更新日期：${
    privacySheet ? LEGAL_META.updateDatePrivacy : LEGAL_META.updateDateTerms
  }`
  const legalClauses = privacySheet ? PRIVACY_CLAUSES : USER_AGREEMENT_CLAUSES

  const iconClassMap = {
    iconPink: styles.iconPink,
    iconBlue: styles.iconBlue,
    iconYellow: styles.iconYellow,
  }

  return (
    <View className={styles.page}>
      <MediaImage
        className={styles.heroBg}
        src={loginPng('welcome-hero-bg.png')}
        mode='aspectFill'
      />
      <View className={styles.sheet}>
        <View className={styles.sheetInner}>
          <View className={styles.valueList}>
            {WELCOME_VALUE_ITEMS.map((item) => (
              <View key={item.key} className={styles.valueRow}>
                <View
                  className={`${styles.iconCircle} ${iconClassMap[item.iconClassKey]}`}
                >
                  <MediaImage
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
                {login.agreedToTerms ? (
                  login.isWeapp && !login.wxPrivacyChecked ? (
                    <View className={styles.loginPrivacyLoading}>
                      <Text className={styles.loginPrivacyLoadingText}>
                        正在检查隐私授权状态…
                      </Text>
                    </View>
                  ) : login.isWeapp && !login.wxPrivacyReady ? (
                    <Button
                      plain
                      className={styles.wxPrivacyAgreeBtn}
                      hoverClass={styles.loginTriggerHover}
                      hoverStayTime={100}
                      openType='agreePrivacyAuthorization'
                      onAgreePrivacyAuthorization={login.handleAgreePrivacyAuthorization}
                    >
                      <Text className={styles.wxPrivacyAgreeBtnText}>
                        同意《小程序用户隐私保护指引》
                      </Text>
                    </Button>
                  ) : login.phoneLoginArmed ? (
                    <Button
                      plain
                      className={`${styles.loginPhoneBtn} ${
                        login.loginLoading ? styles.loginTriggerDisabled : ''
                      }`}
                      hoverClass={styles.loginTriggerHover}
                      hoverStayTime={100}
                      openType='getPhoneNumber'
                      disabled={login.loginLoading}
                      onGetPhoneNumber={login.handleGetPhoneNumber}
                    >
                      <Text className={styles.loginBtnText}>授权手机号并登录</Text>
                    </Button>
                  ) : (
                    <Button
                      plain
                      className={`${styles.loginPhoneBtn} ${
                        login.loginLoading ? styles.loginTriggerDisabled : ''
                      }`}
                      hoverClass={styles.loginTriggerHover}
                      hoverStayTime={100}
                      disabled={login.loginLoading}
                      onClick={login.handleArmPhoneLogin}
                    >
                      <Text className={styles.loginBtnText}>微信一键登录</Text>
                    </Button>
                  )
                ) : (
                  <View
                    className={`${styles.loginTrigger} ${styles.loginTriggerDisabled}`}
                    onClick={login.handleRequireAgreement}
                    hoverClass={styles.loginTriggerHover}
                    hoverStayTime={100}
                  >
                    <View className={styles.loginBtnInner}>
                      <Text className={styles.loginBtnText}>微信一键登录</Text>
                    </View>
                  </View>
                )}
              </View>

              <View className={styles.skipRow} onClick={login.handleSkipGuest}>
                <Text className={styles.skipText}>暂不登录</Text>
                <Text className={styles.skipArrow}>{'>'}</Text>
              </View>
            </View>
          </View>

          <View className={styles.agreeBottom}>
            <View className={styles.agreeRow}>
              <View
                className={styles.checkHit}
                onClick={login.toggleAgree}
                hoverClass={styles.checkHitHover}
                hoverStayTime={70}
              >
                <View
                  className={`${styles.checkBox} ${
                    login.agreedToTerms ? styles.checkBoxOn : ''
                  }`}
                >
                  {login.agreedToTerms ? (
                    <Text className={styles.checkMark}>✓</Text>
                  ) : null}
                </View>
              </View>
              <View className={styles.agreeTextWrap}>
                <Text className={styles.agreeText}>
                  <Text>我已阅读并同意</Text>
                  <Text className={styles.agreeLink} onClick={login.openPrivacy}>
                    《隐私政策》
                  </Text>
                  <Text>与</Text>
                  <Text className={styles.agreeLink} onClick={login.openTerms}>
                    《用户协议》
                  </Text>
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {login.legalSheet ? (
        <LegalSheet
          title={legalTitle}
          meta={legalSub}
          clauses={legalClauses}
          onClose={login.closeLegal}
        />
      ) : null}
    </View>
  )
}
