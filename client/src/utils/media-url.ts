/**
 * 静态资源 CDN URL 解析：仅 /assets/content/ 走 CDN，其余 /assets/ 使用本地包内路径。
 */
import { CDN_ASSET_PREFIXES } from './media-url.constants'

let cachedBaseUrl = (process.env.TARO_APP_MEDIA_CDN ?? '').trim().replace(/\/$/, '')
const listeners = new Set<() => void>()

export function getMediaCdnBaseUrl(): string {
  return cachedBaseUrl
}

export function setMediaCdnBaseUrl(url: string): void {
  const next = url.trim().replace(/\/$/, '')
  if (next === cachedBaseUrl) {
    return
  }
  cachedBaseUrl = next
  listeners.forEach((listener) => listener())
}

export function subscribeMediaCdnBaseUrl(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function shouldResolveMediaPath(path: string): boolean {
  if (!path.startsWith('/assets/')) {
    return false
  }
  return CDN_ASSET_PREFIXES.some((prefix) => path.startsWith(prefix))
}

export function mediaUrl(path: string | null | undefined): string {
  if (!path) {
    return ''
  }
  if (/^https?:\/\//i.test(path)) {
    return path
  }
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (!shouldResolveMediaPath(normalized)) {
    return path
  }
  if (!cachedBaseUrl) {
    return normalized
  }
  return `${cachedBaseUrl}${normalized}`
}
