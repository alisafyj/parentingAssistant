/**
 * 媒体 CDN 配置与 URL 解析服务
 */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  getMediaCdnBaseUrl,
  resolveMediaPayload,
  resolveMediaUrl,
} from './media-url.util';

@Injectable()
export class MediaService {
  constructor(private readonly config: ConfigService) {}

  getCdnBaseUrl(): string {
    return getMediaCdnBaseUrl(this.config.get<string>('MEDIA_CDN_BASE_URL'));
  }

  resolveUrl(path: string | null | undefined): string | null {
    return resolveMediaUrl(path, this.getCdnBaseUrl());
  }

  resolvePayload<T>(payload: T): T {
    return resolveMediaPayload(payload, this.getCdnBaseUrl());
  }
}
