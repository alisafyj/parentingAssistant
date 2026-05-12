/**
 * JWT 载荷类型
 *
 * - sub : 用户 ID（标准 JWT 字段）
 * - jti : 本 token 的唯一 ID，用于黑名单 / refresh 白名单定位
 * - type: 区分 access token / refresh token，避免互相冒用
 * - oid : 微信 openid（短路缓存，便于 Strategy 内做轻量风控判断；非敏感）
 */
export type JwtTokenType = 'access' | 'refresh';

export interface JwtPayload {
  sub: string;
  jti: string;
  type: JwtTokenType;
  oid: string;
  iat?: number;
  exp?: number;
}
