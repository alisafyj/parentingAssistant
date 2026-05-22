import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { User } from '../user/entities/user.entity';
import { UserService } from '../user/user.service';
import { AuthTokenStore } from './auth-token.store';
import { WeChatLoginDto } from './dto/wechat-login.dto';
import { JwtPayload, JwtTokenType } from './interfaces/jwt-payload.interface';
import { WeChatCryptoService } from './services/wechat-crypto.service';
import { WeChatService } from './services/wechat.service';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** access token 过期秒数 */
  expiresIn: number;
}

export interface LoginResult extends TokenPair {
  user: {
    id: string;
    nickname?: string | null;
    avatarUrl?: string | null;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly wechat: WeChatService,
    private readonly wechatCrypto: WeChatCryptoService,
    private readonly users: UserService,
    private readonly tokenStore: AuthTokenStore,
  ) {}

  /**
   * 微信小程序登录主流程
   *
   * 1) code → 微信 code2session → openid / session_key
   * 2) 若提供 encryptedData + iv：解密手机号；否则仅 openid 登录（手机号后续可再绑定）
   * 3) Upsert User
   * 4) 缓存 session_key 到 Redis（key: wx:session:{userId}）
   * 5) 签发 access + refresh
   */
  async loginWithWeChat(dto: WeChatLoginDto): Promise<LoginResult> {
    const hasEnc = Boolean(dto.encryptedData);
    const hasIv = Boolean(dto.iv);
    if (hasEnc !== hasIv) {
      throw new BadRequestException(
        'encryptedData 与 iv 须同时提供以绑定手机号，或同时省略（仅使用 code 登录）',
      );
    }

    const session = await this.wechat.code2Session(dto.code);

    let phone: string | undefined;
    if (hasEnc && hasIv) {
      const phoneInfo = this.wechatCrypto.decryptPhoneInfo(
        session.sessionKey,
        dto.iv!,
        dto.encryptedData!,
      );
      phone = phoneInfo.phoneNumber;
    }

    const user = await this.users.upsertFromWeChat({
      openid: session.openid,
      unionid: session.unionid,
      nickname: dto.nickname,
      avatarUrl: dto.avatarUrl,
      phone: phone ?? null,
    });

    await this.tokenStore.saveWeChatSessionKey(user.id, session.sessionKey);

    const tokens = await this.issueTokens(user);

    return {
      ...tokens,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
      },
    };
  }

  /**
   * 使用 refresh token 续期：
   * - 解签 refresh token；
   * - 校验白名单存在；
   * - 旋转（删旧白名单 + 拉黑旧 access 不在此实现，因为 access 是无状态短时凭证，到期即失效）；
   * - 签发新 token 对。
   */
  async refresh(refreshToken: string): Promise<TokenPair> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.requireConfig('JWT_REFRESH_SECRET'),
      });
    } catch (err) {
      throw new UnauthorizedException('Refresh Token 无效或已过期');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Token 类型不正确');
    }

    const valid = await this.tokenStore.isRefreshValid(
      payload.sub,
      payload.jti,
    );
    if (!valid) {
      throw new UnauthorizedException('Refresh Token 已失效');
    }

    const user = await this.users.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    await this.tokenStore.revokeRefresh(payload.sub, payload.jti);
    return this.issueTokens(user);
  }

  /**
   * 主动登出：
   * - 当前 access token 写入撤销表 +（可选）Redis Bloom；
   * - 若提供 refresh token，则同步从白名单删除；
   * - 清理 Redis 中的微信 session_key。
   */
  async logout(
    userId: string,
    accessJti: string,
    accessExp: number,
    refreshToken?: string,
  ): Promise<void> {
    const expiresAtSec = accessExp;
    const nowSec = Math.floor(Date.now() / 1000);
    if (expiresAtSec > nowSec) {
      await this.tokenStore.revokeAccessToken(
        accessJti,
        userId,
        new Date(expiresAtSec * 1000),
      );
    }
    if (refreshToken) {
      try {
        const payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
          secret: this.requireConfig('JWT_REFRESH_SECRET'),
        });
        if (payload.type === 'refresh' && payload.sub === userId) {
          await this.tokenStore.revokeRefresh(payload.sub, payload.jti);
        }
      } catch {
        /* 忽略无效的 refresh token，登出本身仍应成功 */
      }
    }
    await this.tokenStore.clearWeChatSessionKey(userId);
  }

  /**
   * 注销账户：清理认证态并彻底删除用户相关业务数据。
   */
  async deleteAccount(
    userId: string,
    accessJti: string,
    accessExp: number,
  ): Promise<void> {
    const nowSec = Math.floor(Date.now() / 1000);
    if (accessExp > nowSec) {
      await this.tokenStore.revokeAccessToken(
        accessJti,
        userId,
        new Date(accessExp * 1000),
      );
    }
    await this.tokenStore.clearUserAuthState(userId);
    await this.users.deleteAccount(userId);
  }

  // ---------- 私有：签发 token 对 ----------

  private async issueTokens(user: User): Promise<TokenPair> {
    const accessJti = randomUUID();
    const refreshJti = randomUUID();
    const accessExpiresIn = this.config.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      '2h',
    );
    const refreshExpiresIn = this.config.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '30d',
    );

    const accessToken = await this.signToken(
      user,
      'access',
      accessJti,
      accessExpiresIn,
      this.requireConfig('JWT_ACCESS_SECRET'),
    );
    const refreshToken = await this.signToken(
      user,
      'refresh',
      refreshJti,
      refreshExpiresIn,
      this.requireConfig('JWT_REFRESH_SECRET'),
    );

    const refreshTtl = this.parseExpiresInToSeconds(refreshExpiresIn);
    await this.tokenStore.saveRefresh(user.id, refreshJti, refreshTtl);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.parseExpiresInToSeconds(accessExpiresIn),
    };
  }

  private signToken(
    user: User,
    type: JwtTokenType,
    jti: string,
    expiresIn: string,
    secret: string,
  ): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      jti,
      type,
      oid: user.openid,
    };
    return this.jwt.signAsync(payload, {
      secret,
      expiresIn: this.parseExpiresInToSeconds(expiresIn),
    });
  }

  /**
   * 把形如 '2h' / '30d' / '3600' 的 expiresIn 字符串折算成秒数。
   * 仅做简单单位识别（s/m/h/d），足够 JWT 场景使用。
   */
  private parseExpiresInToSeconds(expiresIn: string): number {
    const match = /^(\d+)\s*([smhd])?$/i.exec(expiresIn.trim());
    if (!match) return 0;
    const value = parseInt(match[1], 10);
    const unit = (match[2] ?? 's').toLowerCase();
    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 60 * 60 * 24;
      default:
        return value;
    }
  }

  private requireConfig(key: string): string {
    const v = this.config.get<string>(key);
    if (!v) {
      throw new Error(`${key} 未配置`);
    }
    return v;
  }
}
