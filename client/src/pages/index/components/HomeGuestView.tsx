/**
 * 首页游客态：引导登录
 */
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import styles from '../index.module.scss'

export function HomeGuestView() {
  return (
    <View className={styles.page}>
      <View className={styles.guestBox}>
        <Text className={styles.guestTitle}>登录后同步宝宝周龄</Text>
        <Text className={styles.guestText}>
          创建宝宝档案后，就能看到专属首页内容啦。
        </Text>
        <View
          className={styles.guestButton}
          onClick={() => void Taro.reLaunch({ url: '/pages/welcome/index' })}
        >
          <Text>去登录</Text>
        </View>
      </View>
    </View>
  )
}
