import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { AuthTokenStore } from '../auth-token.store';

/**
 * JWT Access Token 策略
 *
 * - 仅校验 access 类型 token；refresh token 由专用接口流程校验；
 * - 命中黑名单立即 401；
 * - 校验通过后挂载 {@link AuthUser} 到 req.user，供 @CurrentUser() 取用。
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly tokenStore: AuthTokenStore,
  ) {
    const secret = config.get<string>('JWT_ACCESS_SECRET');
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET 未配置');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Token 类型不正确');
    }

    const blacklisted = await this.tokenStore.isAccessBlacklisted(payload.jti);
    if (blacklisted) {
      throw new UnauthorizedException('登录已失效，请重新登录');
    }

    return {
      userId: payload.sub,
      openid: payload.oid,
      jti: payload.jti,
      exp: payload.exp ?? 0,
    };
  }
}
