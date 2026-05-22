/**
 * 首页游客态：价值展示橱窗与登录转化入口。
 */
import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { HOME_ASSETS } from '../constants'
import styles from '../index.module.scss'

const FAQ_ITEMS = [
  {
    id: 'food',
    icon: HOME_ASSETS.vaccine,
    title: '宝宝几个月可以添加辅食？',
    desc: '一般在满 6 个月后，可以尝试泥糊状辅食...',
  },
  {
    id: 'sleep',
    icon: HOME_ASSETS.sleep,
    title: '宝宝晚上睡不好怎么办？',
    desc: '建立规律作息、营造安静舒适的睡眠环境...',
  },
]

export function HomeGuestView() {
  const openLoginGuide = (scene: string) => {
    void Taro.showModal({
      title: '登录解锁专属内容',
      content: `${scene}需要先登录并创建宝宝档案，登录后可同步宝宝周龄，获得更贴合宝宝阶段的育儿建议。`,
      confirmText: '立即登录',
      confirmColor: '#ff5f77',
      success: (res) => {
        if (res.confirm) {
          void Taro.reLaunch({ url: '/pages/welcome/index' })
        }
      },
    })
  }

  return (
    <View className={styles.guestPage}>
      <View className={styles.guestHeader}>
        <Text className={styles.guestHeaderTitle}>首页</Text>
        <View className={styles.guestStatusPill}>
          <Text className={styles.guestStatusIcon}>♙</Text>
          <Text>未登录</Text>
        </View>
      </View>

      <ScrollView className={styles.guestScroll} scrollY enhanced showScrollbar={false}>
        <View className={styles.guestContent}>
          <View className={styles.guestHero}>
            <Image
              className={styles.guestHeroImage}
              src='/assets/login/welcome-hero-bg.png'
              mode='aspectFill'
            />
            <View className={styles.guestHeroCopy}>
              <Text className={styles.guestHeroTitle}>欢迎来到</Text>
              <Text className={styles.guestHeroBrand}>育儿助手</Text>
              <Text className={styles.guestHeroSub}>科学育儿 · 陪伴成长</Text>
            </View>
          </View>

          <View className={styles.guestLoginCard}>
            <View className={styles.guestLoginIconWrap}>
              <Text className={styles.guestLoginIcon}>♙</Text>
            </View>
            <View className={styles.guestLoginTextWrap}>
              <Text className={styles.guestLoginText}>登录后即可同步宝宝周龄，</Text>
              <Text className={styles.guestLoginText}>获得专属内容推送</Text>
            </View>
            <View
              className={styles.guestLoginButton}
              onClick={() => void Taro.reLaunch({ url: '/pages/welcome/index' })}
            >
              <Text>立即登录</Text>
            </View>
          </View>

          <View
            className={styles.guestSampleCard}
            onClick={() => openLoginGuide('查看本周专属育儿建议')}
          >
            <View className={styles.guestSectionHead}>
              <View className={styles.guestSectionTitleWrap}>
                <Image className={styles.guestSectionIcon} src={HOME_ASSETS.milestone} mode='aspectFit' />
                <Text className={styles.guestSectionTitle}>本周期待（示例）</Text>
              </View>
              <Text className={styles.guestSampleBadge}>仅为示例内容</Text>
            </View>
            <View className={styles.guestFeatureRow}>
              <View className={styles.guestBabyCover}>
                <Image
                  className={styles.guestBabyImage}
                  src='/assets/guest/game_cover_grasping.png'
                  mode='aspectFill'
                />
                <View className={styles.guestLockBubble}>
                  <Text>♙</Text>
                </View>
              </View>
              <View className={styles.guestFeatureText}>
                <Text className={styles.guestFeatureAge}>示例：宝宝第 24 周</Text>
                <Text className={styles.guestFeatureTitle}>宝宝正在探索世界的奇妙！</Text>
                <Text className={styles.guestFeatureDesc}>大动作发展、语言萌芽、社交互动...</Text>
              </View>
            </View>
            <View className={styles.guestLockedTip}>
              <Text>♙ 登录后查看根据宝宝周龄定制的发育建议</Text>
            </View>
          </View>

          <View className={styles.guestSampleCard}>
            <View className={styles.guestSectionHead}>
              <View className={styles.guestSectionTitleWrap}>
                <Image className={styles.guestSectionIcon} src={HOME_ASSETS.faq} mode='aspectFit' />
                <Text className={styles.guestSectionTitle}>新手爸妈常见问题</Text>
              </View>
              <Text className={styles.guestSampleBadge}>仅为示例内容</Text>
            </View>
            {FAQ_ITEMS.map((item) => (
              <View
                key={item.id}
                className={styles.guestFaqRow}
                onClick={() => openLoginGuide('查看更多问题与专业解答')}
              >
                <View className={styles.guestFaqIconWrap}>
                  <Image className={styles.guestFaqIcon} src={item.icon} mode='aspectFit' />
                </View>
                <View className={styles.guestFaqText}>
                  <Text className={styles.guestFaqTitle}>{item.title}</Text>
                  <Text className={styles.guestFaqDesc}>{item.desc}</Text>
                </View>
                <Text className={styles.guestFaqLock}>♙</Text>
              </View>
            ))}
            <View
              className={styles.guestMoreRow}
              onClick={() => openLoginGuide('查看更多育儿问题')}
            >
              <Text>♙ 登录后查看更多问题与专业解答</Text>
              <Text>›</Text>
            </View>
          </View>

          <View className={styles.guestFloatingLogin}>
            <Image className={styles.guestFloatingIcon} src={HOME_ASSETS.milestone} mode='aspectFit' />
            <Text>登录解锁更多功能 ✨</Text>
            <Text className={styles.guestFloatingClose}>×</Text>
          </View>

          <Text className={styles.disclaimer}>
            本工具仅提供健康科普信息，不构成医疗建议或诊断。
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}
