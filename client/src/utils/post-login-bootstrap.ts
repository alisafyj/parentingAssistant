/**
 * 登录成功 / 欢迎页已登录回访后的会话引导：以服务端宝宝列表决定去向。
 */
import Taro from '@tarojs/taro'
import { STORAGE_CURRENT_BABY } from '../constants/storage-keys'
import type { CurrentBabyState } from '../types/user'
import {
  resolveCurrentBaby,
  type ResolvedCurrentBaby,
} from './resolve-current-baby'

/** 登录后会话引导的目标页 */
export type PostLoginRoute =
  | '/pages/index/index'
  | '/pages/baby/create/index'

export interface PostLoginBootstrapResult {
  route: PostLoginRoute
  /** 解析到的当前宝宝；列表为空或网络失败时为 null */
  resolved: ResolvedCurrentBaby | null
  /** 列表接口失败时走首页兜底，避免老用户误入创建页 */
  listFetchFailed: boolean
}

function persistCurrentBabyState(state: CurrentBabyState): void {
  Taro.setStorageSync(STORAGE_CURRENT_BABY, JSON.stringify(state))
}

/**
 * 拉取宝宝列表并决定登录后应进入的页面。
 * 与 PRD 2.1.2、首页 resolveCurrentBaby 规则一致。
 */
export async function postLoginBootstrap(
  currentBaby: CurrentBabyState | null | undefined,
): Promise<PostLoginBootstrapResult> {
  try {
    const resolved = await resolveCurrentBaby(currentBaby)
    if (!resolved) {
      return {
        route: '/pages/baby/create/index',
        resolved: null,
        listFetchFailed: false,
      }
    }
    persistCurrentBabyState(resolved.state)
    return {
      route: '/pages/index/index',
      resolved,
      listFetchFailed: false,
    }
  } catch {
    return {
      route: '/pages/index/index',
      resolved: null,
      listFetchFailed: true,
    }
  }
}

/** 宝宝 id 已失效、自动切换到列表第一项时的轻提示 */
export function toastBabyFallbackIfNeeded(
  resolved: ResolvedCurrentBaby | null,
): void {
  if (!resolved?.fallbackFromStale) {
    return
  }
  const name = resolved.baby.name?.trim() || '宝宝'
  void Taro.showToast({
    title: `已为你切换到${name}`,
    icon: 'none',
    duration: 2000,
  })
}
