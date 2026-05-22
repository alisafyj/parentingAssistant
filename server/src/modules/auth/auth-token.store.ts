import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { RedisService } from '../redis/redis.service';
import { AccessTokenRevocation } from './entities/access-token-revocation.entity';

/**
 * Token 缓存层
 *
 * - Refresh 白名单：`auth:rt:{userId}:{jti}`；
 * - Access 登出：**Redis 黑名单** `auth:bl:access:{jti}`（TTL = access 剩余有效期）
 *   + **PostgreSQL** `access_token_revocations`（防止 Redis 驱逐丢键后仍能拦截）；
 * - 微信 session_key：`wx:session:{userId}`。
 */
@Injectable()
export class AuthTokenStore {
  private static readonly REFRESH_PREFIX = 'auth:rt';
  private static readonly ACCESS_REDIS_BL_PREFIX = 'auth:bl:access';
  private static readonly WX_SESSION_PREFIX = 'wx:session';

  constructor(
    private readonly redis: RedisService,
    @InjectRepository(AccessTokenRevocation)
    private readonly revocations: Repository<AccessTokenRevocation>,
  ) {}

  refreshKey(userId: string, jti: string): string {
    return `${AuthTokenStore.REFRESH_PREFIX}:${userId}:${jti}`;
  }

  async saveRefresh(
    userId: string,
    jti: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redis.setex(this.refreshKey(userId, jti), ttlSeconds, '1');
  }

  async isRefreshValid(userId: string, jti: string): Promise<boolean> {
    return this.redis.exists(this.refreshKey(userId, jti));
  }

  async revokeRefresh(userId: string, jti: string): Promise<void> {
    await this.redis.del(this.refreshKey(userId, jti));
  }

  accessRedisBlacklistKey(jti: string): string {
    return `${AuthTokenStore.ACCESS_REDIS_BL_PREFIX}:${jti}`;
  }

  async revokeAccessToken(
    jti: string,
    userId: string,
    accessExpiresAt: Date,
  ): Promise<void> {
    if (accessExpiresAt.getTime() <= Date.now()) {
      return;
    }

    await this.revocations.upsert(
      { jti, userId, expiresAt: accessExpiresAt },
      { conflictPaths: ['jti'] },
    );

    const ttlSec = Math.max(
      1,
      Math.ceil((accessExpiresAt.getTime() - Date.now()) / 1000),
    );
    await this.redis.setex(this.accessRedisBlacklistKey(jti), ttlSec, '1');
  }

  /**
   * 是否已撤销：Redis  O(1)；未命中则查库（应对 Redis 丢键或仅落库场景）。
   */
  async isAccessBlacklisted(jti: string): Promise<boolean> {
    if (await this.redis.exists(this.accessRedisBlacklistKey(jti))) {
      return true;
    }
    const row = await this.revocations.findOne({
      where: { jti, expiresAt: MoreThan(new Date()) },
    });
    return !!row;
  }

  sessionKey(userId: string): string {
    return `${AuthTokenStore.WX_SESSION_PREFIX}:${userId}`;
  }

  async saveWeChatSessionKey(
    userId: string,
    sessionKey: string,
    ttlSeconds = 60 * 60 * 24 * 7,
  ): Promise<void> {
    await this.redis.setex(this.sessionKey(userId), ttlSeconds, sessionKey);
  }

  async getWeChatSessionKey(userId: string): Promise<string | null> {
    return this.redis.get(this.sessionKey(userId));
  }

  async clearWeChatSessionKey(userId: string): Promise<void> {
    await this.redis.del(this.sessionKey(userId));
  }

  /** 清理某个用户的全部 refresh token 与微信 session。 */
  async clearUserAuthState(userId: string): Promise<void> {
    const refreshPattern = `${AuthTokenStore.REFRESH_PREFIX}:${userId}:*`;
    const keys = await this.scanKeys(refreshPattern);
    keys.push(this.sessionKey(userId));
    if (keys.length > 0) {
      await this.redis.raw().del(...keys);
    }
  }

  private async scanKeys(pattern: string): Promise<string[]> {
    const keys: string[] = [];
    let cursor = '0';
    do {
      const [nextCursor, batch] = (await this.redis.raw().scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      )) as [string, string[]];
      cursor = nextCursor;
      keys.push(...batch);
    } while (cursor !== '0');

    return keys;
  }
}
