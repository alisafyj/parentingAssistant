/**
 * 清除非登录类本地缓存（设置页「清除本地缓存」）
 */
import Taro from '@tarojs/taro'
import {
  STORAGE_IS_GUEST,
  STORAGE_MEDIA_CDN,
  STORAGE_USER_FEEDBACK,
} from '../constants/storage-keys'

const CACHE_PREFIXES = ['xz_early_edu_weekly_v1_', 'xz_health_schedule_'] as const

export function clearNonAuthLocalCache(): void {
  try {
    Taro.removeStorageSync(STORAGE_MEDIA_CDN)
    Taro.removeStorageSync(STORAGE_USER_FEEDBACK)
    const info = Taro.getStorageInfoSync()
    for (const key of info.keys) {
      if (CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        Taro.removeStorageSync(key)
      }
    }
  } catch {
    /* 忽略 */
  }
  if (Taro.getStorageSync(STORAGE_IS_GUEST)) {
    /* 游客标记保留 */
  }
}
