import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

/**
 * 全局 JWT 守卫
 *
 * 通过 APP_GUARD 注册为全局守卫，默认保护所有 HTTP 接口。
 * - 若控制器/方法上有 @Public()，直接放行；
 * - 否则走 passport-jwt 验证流程；
 * - 任何失败（缺 token / 签名错 / 过期 / 黑名单）统一 401。
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    return super.canActivate(context);
  }

  handleRequest<TUser>(
    err: unknown,
    user: TUser,
    info: unknown,
  ): TUser {
    if (err || !user) {
      throw new UnauthorizedException('未登录或登录已过期');
    }
    return user;
  }
}
