import { ExecutionContext, createParamDecorator } from '@nestjs/common';

/**
 * 当前登录用户上下文。
 * 由 JwtStrategy.validate 返回值组装而成，绝不包含手机号等 PII。
 */
export interface AuthUser {
  /** 用户 ID */
  userId: string;
  /** 微信 openid（便于直接做风控判断） */
  openid: string;
  /** 当前 access token 的 jti，用于登出时拉黑 */
  jti: string;
  /** access token 过期时间戳（秒） */
  exp: number;
}

/**
 * 在 Controller 参数上注入当前登录用户。
 *
 * 使用方式：
 *   @Get('me')
 *   getMe(@CurrentUser() user: AuthUser) { ... }
 *
 * 也支持取单个字段：@CurrentUser('userId') userId: string
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;
    if (!user) {
      return undefined;
    }
    return data ? user[data] : user;
  },
);
