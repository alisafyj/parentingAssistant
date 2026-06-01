/**
 * 法律相关页面跳转。
 */
import Taro from '@tarojs/taro'

/** 打开免责声明独立页 */
export function navigateToDisclaimer(): void {
  void Taro.navigateTo({ url: '/pages/legal/disclaimer/index' })
}
