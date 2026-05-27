/**
 * 火山引擎 TOS 对象上传（宝宝头像等用户生成内容）
 */
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { TosClient } from '@volcengine/tos-sdk';
import { getMediaCdnBaseUrl } from './media-url.util';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export interface TosUploadedObject {
  /** 对外可访问的完整 URL */
  url: string;
  /** TOS 对象 key */
  key: string;
}

@Injectable()
export class TosStorageService {
  private readonly logger = new Logger(TosStorageService.name);
  private client: TosClient | null = null;

  constructor(private readonly config: ConfigService) {}

  /**
   * 上传宝宝头像到 TOS，路径与静态 assets 层级一致便于 CDN 回源。
   */
  async uploadBabyAvatar(
    babyId: string,
    file: Express.Multer.File,
  ): Promise<TosUploadedObject> {
    const key = `assets/uploads/baby-avatars/${babyId}/${Date.now()}-${randomUUID()}${TosStorageService.extFromFile(file)}`;
    return this.putImageObject(file, key, '头像上传失败，请稍后重试');
  }

  /** 辅食计划互动照片 */
  async uploadSolidFoodPhoto(
    babyId: string,
    mealPlanId: string,
    file: Express.Multer.File,
  ): Promise<TosUploadedObject> {
    const key = `assets/uploads/solid-food/${babyId}/${mealPlanId}/${Date.now()}-${randomUUID()}${TosStorageService.extFromFile(file)}`;
    return this.putImageObject(file, key, '照片上传失败，请稍后重试');
  }

  private async putImageObject(
    file: Express.Multer.File,
    key: string,
    failureMessage: string,
  ): Promise<TosUploadedObject> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('请上传图片文件');
    }
    if (file.size > MAX_BYTES) {
      throw new BadRequestException('图片大小不能超过 5MB');
    }
    const mime = (file.mimetype ?? '').toLowerCase();
    if (!ALLOWED_MIME.has(mime)) {
      throw new BadRequestException('仅支持 JPG、PNG、WebP 格式');
    }

    const client = this.getClient();
    const bucket = this.requireConfig('TOS_BUCKET');

    try {
      await client.putObject({
        bucket,
        key,
        body: file.buffer,
        contentType: mime,
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `TOS 上传失败 key=${key} reason=${detail}`,
        err instanceof Error ? err.stack : undefined,
      );
      if (/signature/i.test(detail)) {
        throw new ServiceUnavailableException(
          'TOS 密钥校验失败，请核对 TOS_ACCESS_KEY_ID / TOS_SECRET_ACCESS_KEY 是否为同一对密钥',
        );
      }
      throw new ServiceUnavailableException(failureMessage);
    }

    const cdnBase = getMediaCdnBaseUrl(
      this.config.get<string>('MEDIA_CDN_BASE_URL'),
    );
    const url = cdnBase ? `${cdnBase}/${key}` : `/${key}`;

    return { url, key };
  }

  private getClient(): TosClient {
    if (this.client) {
      return this.client;
    }

    const accessKeyId = this.requireConfig('TOS_ACCESS_KEY_ID');
    // 控制台 Secret 可能以 == 结尾，须原样使用，不可 Base64 解码
    const accessKeySecret = this.requireConfig('TOS_SECRET_ACCESS_KEY');
    const region = this.config.get<string>('TOS_REGION', 'cn-beijing');
    const endpoint =
      this.config.get<string>('TOS_ENDPOINT') ??
      `tos-${region}.volces.com`;

    this.client = new TosClient({
      accessKeyId,
      accessKeySecret,
      region,
      endpoint,
    });

    return this.client;
  }

  private static extFromFile(file: Express.Multer.File): string {
    return TosStorageService.extFromMime((file.mimetype ?? '').toLowerCase());
  }

  private static extFromMime(mime: string): string {
    switch (mime) {
      case 'image/png':
        return '.png';
      case 'image/webp':
        return '.webp';
      default:
        return '.jpg';
    }
  }

  private requireConfig(key: string): string {
    const value = this.config.get<string>(key)?.trim();
    if (!value) {
      throw new ServiceUnavailableException(`${key} 未配置，无法上传头像`);
    }
    return value;
  }
}
