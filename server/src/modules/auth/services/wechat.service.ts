import { HttpService } from '@nestjs/axios';
import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

/**
 * 微信 code2session 接口返回结构
 * @see https://developers.weixin.qq.com/miniprogram/dev/api-backend/open-api/login/auth.code2Session.html
 */
interface WeChatSessionRaw {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

/** 业务化后的微信 session 对象（不再暴露下划线命名） */
export interface WeChatSession {
  openid: string;
  sessionKey: string;
  unionid?: string;
}

@Injectable()
export class WeChatService {
  private readonly logger = new Logger(WeChatService.name);
  private static readonly CODE2SESSION_URL =
    'https://api.weixin.qq.com/sns/jscode2session';

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  /**
   * 使用前端传入的 `code` 调用 code2session，换取 openid + session_key。
   *
   * 错误转换策略：
   * - 微信 HTTP 请求失败  → 503 ServiceUnavailable
   * - errcode !== 0       → 400 Bad Request（避免把微信错误码直接透出）
   * - 缺字段              → 400 Bad Request
   */
  async code2Session(code: string): Promise<WeChatSession> {
    const appid =
      this.config.get<string>('WECHAT_APP_ID') ??
      this.config.get<string>('WX_APP_ID');
    const secret =
      this.config.get<string>('WECHAT_APP_SECRET') ??
      this.config.get<string>('WX_APP_SECRET');
    if (!appid || !secret) {
      throw new Error(
        '请在环境变量中配置 WECHAT_APP_ID / WECHAT_APP_SECRET（或兼容 WX_APP_ID / WX_APP_SECRET）',
      );
    }

    let raw: WeChatSessionRaw;
    try {
      const response = await firstValueFrom(
        this.http.get<WeChatSessionRaw>(WeChatService.CODE2SESSION_URL, {
          params: {
            appid,
            secret,
            js_code: code,
            grant_type: 'authorization_code',
          },
          timeout: 5000,
        }),
      );
      raw = response.data;
    } catch (err) {
      this.logger.error(
        `调用微信 code2session 失败：${(err as Error).message}`,
      );
      throw new ServiceUnavailableException('微信登录服务暂时不可用');
    }

    if (raw.errcode && raw.errcode !== 0) {
      this.logger.warn(`微信 code2session 业务错误 errcode=${raw.errcode}`);
      throw new HttpException(
        '微信登录凭证无效，请重试',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!raw.openid || !raw.session_key) {
      throw new HttpException(
        '微信登录返回数据异常',
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      openid: raw.openid,
      sessionKey: raw.session_key,
      unionid: raw.unionid,
    };
  }

  /** 校验解密后 watermark.appid 是否与本服务一致 */
  verifyWatermarkAppId(watermarkAppId: string): boolean {
    const appid =
      this.config.get<string>('WECHAT_APP_ID') ??
      this.config.get<string>('WX_APP_ID');
    return !!appid && appid === watermarkAppId;
  }
}
