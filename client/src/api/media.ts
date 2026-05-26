/**
 * 媒体 CDN 配置 API
 */
import { get } from '../utils/request'

export interface MediaConfig {
  cdnBaseUrl: string
}

export function getMediaConfig(): Promise<MediaConfig> {
  return get<MediaConfig>('/media/config', { skipAuth: true })
}
