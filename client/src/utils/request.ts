import Taro from '@tarojs/taro'
import { STORAGE_REFRESH_TOKEN } from '../constants/storage-keys'
import type { ApiEnvelope } from '../types/api'
import { ApiBusinessError } from '../types/api'
import {
  clearPersistedAuth,
  persistTokens,
  readAuthSnapshot,
} from './token-sync'

function getBaseUrl(): string {
  const base = process.env.TARO_APP_API ?? ''
  if (!base) {
    console.warn('[request] 未配置 TARO_APP_API')
  }
  return base.replace(/\/$/, '')
}

export interface RequestExtra {
  /** 为 true 时不带 Authorization（登录、刷新等） */
  skipAuth?: boolean
}

export type RequestOptions = Omit<Taro.request.Option, 'url'> & {
  url: string
} & RequestExtra

type PendingTask = {
  resolve: (v: unknown) => void
  reject: (e: unknown) => void
  options: RequestOptions
}

let isRefreshing = false
const pendingQueue: PendingTask[] = []

function buildFullUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) {
    return url
  }
  const base = getBaseUrl()
  const path = url.startsWith('/') ? url : `/${url}`
  return `${base}${path}`
}

function isAuthRefreshRequest(pathOrUrl: string): boolean {
  return pathOrUrl.includes('/auth/refresh')
}

function isUnauthorized(statusCode: number, body: unknown): boolean {
  if (statusCode === 401) {
    return true
  }
  if (body && typeof body === 'object' && 'code' in body) {
    return (body as ApiEnvelope<unknown>).code === 401
  }
  return false
}

/**
 * 原生请求刷新接口，避免再走封装层导致递归。
 */
async function fetchRefreshTokenPair(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string } | null> {
  const res = await Taro.request<
    ApiEnvelope<{ accessToken: string; refreshToken: string; expiresIn?: number }>
  >({
    url: buildFullUrl('/auth/refresh'),
    method: 'POST',
    header: {
      'Content-Type': 'application/json',
    },
    data: { refreshToken },
  })

  const body = res.data
  if (!body || typeof body !== 'object') {
    return null
  }
  if (body.code === 200 && body.data?.accessToken && body.data?.refreshToken) {
    return {
      accessToken: body.data.accessToken,
      refreshToken: body.data.refreshToken,
    }
  }
  return null
}

function clearSessionAndGoLogin(reason: string): void {
  clearPersistedAuth()
  void Taro.showToast({ title: reason, icon: 'none', duration: 2000 })
  setTimeout(() => {
    void Taro.reLaunch({ url: '/pages/welcome/index' })
  }, 400)
}

/**
 * 无感刷新 + 队列：只有首个 401 触发 refresh，其余在队列等待刷新完成后携带新 Token 重试。
 */
function enqueueAndRefresh<T>(options: RequestOptions): Promise<T> {
  return new Promise((resolve, reject) => {
    pendingQueue.push({
      resolve: resolve as (v: unknown) => void,
      reject,
      options: { ...options },
    })

    if (isRefreshing) {
      return
    }

    const refresh = Taro.getStorageSync(STORAGE_REFRESH_TOKEN) as
      | string
      | undefined
    if (!refresh) {
      const tasks = pendingQueue.splice(0, pendingQueue.length)
      tasks.forEach((t) => {
        t.reject(new ApiBusinessError(401, '未登录'))
      })
      clearSessionAndGoLogin('请先登录')
      return
    }

    isRefreshing = true
    void fetchRefreshTokenPair(refresh)
      .then((pair) => {
        const tasks = pendingQueue.splice(0, pendingQueue.length)
        isRefreshing = false

        if (!pair) {
          tasks.forEach((t) => {
            t.reject(new ApiBusinessError(401, '登录已过期'))
          })
          clearSessionAndGoLogin('登录已过期，请重新登录')
          return
        }

        persistTokens(pair.accessToken, pair.refreshToken)

        tasks.forEach((t) => {
          void requestOnce<T>(t.options, true)
            .then(t.resolve)
            .catch(t.reject)
        })
      })
      .catch(() => {
        const tasks = pendingQueue.splice(0, pendingQueue.length)
        isRefreshing = false
        tasks.forEach((t) => {
          t.reject(new ApiBusinessError(401, '网络异常'))
        })
        clearSessionAndGoLogin('登录已过期，请重新登录')
      })
  })
}

/**
 * 单次请求：`afterRefreshRetry=true` 表示刷新后的重试，若仍 401 则不再二次刷新，直接清会话。
 */
async function requestOnce<T>(
  options: RequestOptions,
  afterRefreshRetry: boolean,
): Promise<T> {
  const header: Record<string, string> = {
    ...((options.header as Record<string, string>) ?? {}),
  }
  if (!options.skipAuth) {
    const snap = readAuthSnapshot()
    if (snap.accessToken) {
      header.Authorization = `Bearer ${snap.accessToken}`
    }
  }
  if (
    !header['Content-Type'] &&
    options.method &&
    options.method !== 'GET'
  ) {
    header['Content-Type'] = 'application/json'
  }

  const fullUrl = buildFullUrl(options.url)
  let res: Taro.request.SuccessCallbackResult<ApiEnvelope<T>>
  try {
    res = await Taro.request<ApiEnvelope<T>>({
      ...options,
      url: fullUrl,
      header,
    })
  } catch (err) {
    console.error('[request] 网络异常', {
      url: fullUrl,
      method: options.method,
      err,
    })
    void Taro.showToast({ title: '网络异常', icon: 'none' })
    throw new ApiBusinessError(0, '网络异常')
  }

  const statusCode = res.statusCode ?? 0
  const body = res.data

  if (isUnauthorized(statusCode, body)) {
    const shouldNotRefresh =
      options.skipAuth ||
      isAuthRefreshRequest(options.url) ||
      afterRefreshRetry

    if (shouldNotRefresh) {
      if (!options.skipAuth) {
        clearSessionAndGoLogin('登录已过期，请重新登录')
      }
      throw new ApiBusinessError(
        401,
        (body as ApiEnvelope<T> | undefined)?.message ?? '未授权',
      )
    }

    return enqueueAndRefresh<T>(options)
  }

  if (!body || typeof body !== 'object' || !('code' in body)) {
    void Taro.showToast({ title: '服务响应异常', icon: 'none' })
    throw new ApiBusinessError(statusCode || 500, '服务响应异常')
  }

  if (body.code !== 200) {
    void Taro.showToast({
      title: body.message || '请求失败',
      icon: 'none',
    })
    throw new ApiBusinessError(body.code, body.message || '请求失败')
  }

  return body.data as T
}

function buildQuery(
  params?: Record<string, string | number | boolean | undefined>,
): string {
  if (!params) {
    return ''
  }
  const pairs: string[] = []
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined) {
      return
    }
    pairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  })
  return pairs.length ? `?${pairs.join('&')}` : ''
}

/** 对外统一入口：需要鉴权时默认带 Bearer */
export function request<T>(options: RequestOptions): Promise<T> {
  return requestOnce<T>({ ...options }, false)
}

export function get<T>(
  url: string,
  params?: Record<string, string | number | boolean | undefined>,
  extra?: RequestExtra,
): Promise<T> {
  return request<T>({
    url: `${url}${buildQuery(params)}`,
    method: 'GET',
    skipAuth: extra?.skipAuth,
  })
}

export function post<T>(
  url: string,
  data?: unknown,
  extra?: RequestExtra,
): Promise<T> {
  return request<T>({
    url,
    method: 'POST',
    data,
    skipAuth: extra?.skipAuth,
  })
}

export function put<T>(
  url: string,
  data?: unknown,
  extra?: RequestExtra,
): Promise<T> {
  return request<T>({
    url,
    method: 'PUT',
    data,
    skipAuth: extra?.skipAuth,
  })
}

export function patch<T>(
  url: string,
  data?: unknown,
  extra?: RequestExtra,
): Promise<T> {
  return request<T>({
    url,
    method: 'PATCH',
    data,
    skipAuth: extra?.skipAuth,
  })
}

export function del<T>(url: string, extra?: RequestExtra): Promise<T> {
  return request<T>({
    url,
    method: 'DELETE',
    skipAuth: extra?.skipAuth,
  })
}

/**
 * multipart 上传（如头像）；Taro.uploadFile 不走 JSON request 封装，但复用 Token 与 baseUrl。
 */
export async function uploadFile<T>(
  url: string,
  filePath: string,
  fieldName = 'file',
  formData?: Record<string, string>,
): Promise<T> {
  const snap = readAuthSnapshot()
  const fullUrl = buildFullUrl(url)

  let res: Taro.uploadFile.SuccessCallbackResult
  try {
    res = await Taro.uploadFile({
      url: fullUrl,
      filePath,
      name: fieldName,
      formData,
      header: snap.accessToken
        ? { Authorization: `Bearer ${snap.accessToken}` }
        : {},
    })
  } catch {
    void Taro.showToast({ title: '上传失败', icon: 'none' })
    throw new ApiBusinessError(0, '上传失败')
  }

  let body: ApiEnvelope<T> | null = null
  try {
    body = JSON.parse(res.data) as ApiEnvelope<T>
  } catch {
    void Taro.showToast({ title: '上传响应异常', icon: 'none' })
    throw new ApiBusinessError(res.statusCode || 500, '上传响应异常')
  }

  if (res.statusCode === 401 || body?.code === 401) {
    clearSessionAndGoLogin('登录已过期，请重新登录')
    throw new ApiBusinessError(401, body?.message ?? '未授权')
  }

  if (!body || body.code !== 200) {
    void Taro.showToast({ title: body?.message || '上传失败', icon: 'none' })
    throw new ApiBusinessError(body?.code ?? res.statusCode, body?.message ?? '上传失败')
  }

  return body.data as T
}
