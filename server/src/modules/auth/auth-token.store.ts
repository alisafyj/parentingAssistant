import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { RedisService } from '../redis/redis.service';
import { AccessTokenRevocation } from './entities/access-token-revocation.entity';

/**
 * Token 缓存层
 *
 * 设计：
 * - Refresh token 走「白名单」：登录/刷新时写入 `auth:rt:{userId}:{jti}`；
 * - Access token 登出撤销：先 **落库** `access_token_revocations`，再写入 **RedisBloom**
 *   按小时分桶的 `BF.ADD`（极省内存；恶意大量登出不会像 `SET jti -> 1` 那样每条占满字符串开销）；
 * - 校验顺序：`BF.EXISTS` 任一分桶为 1 → 再查库确认（消除 Bloom 假阳性）；全分桶为 0 → **必未撤销**（无假阴性，省略 DB）；
 * - 若 Redis 未加载 RedisBloom 模块，自动降级为**纯数据库**查询（功能正确，仅 QPS 略高）；
 * - 微信 session_key 仍走 `session:wx:{userId}`。
 */
@Injectable()
export class AuthTokenStore {
  private static readonly REFRESH_PREFIX = 'auth:rt';
  private static readonly ACCESS_BLOOM_PREFIX = 'auth:bl:access:bloom';
  private static readonly WX_SESSION_PREFIX = 'session:wx';

  private readonly logger = new Logger(AuthTokenStore.name);
  /** 一旦检测到 `BF.*` 不可用，进程内不再重复尝试 Bloom（直至重启） */
  private bloomModuleDisabled = false;

  private readonly bloomBucketTtlSeconds: number;
  private readonly bloomBucketLookback: number;

  constructor(
    private readonly redis: RedisService,
    private readonly config: ConfigService,
    @InjectRepository(AccessTokenRevocation)
    private readonly revocations: Repository<AccessTokenRevocation>,
  ) {
    this.bloomBucketTtlSeconds = this.config.get<number>(
      'ACCESS_BLOOM_BUCKET_TTL_SECONDS',
      6 * 3600,
    );
    this.bloomBucketLookback = this.config.get<number>(
      'ACCESS_BLOOM_BUCKET_LOOKBACK',
      6,
    );
  }

  // ---------- refresh whitelist ----------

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

  // ---------- access revoke：Bloom + PostgreSQL ----------

  /**
   * 将仍在有效期内的 access token 标记为已撤销。
   * 1) `UPSERT` 数据库（权威源，支持灾难恢复后 Bloom 丢失仍能拦截）；
   * 2) `BF.ADD` 当前 UTC 小时分桶（需 Redis Stack / RedisBloom）；
   * 3) 延长分桶 key TTL，到期后整桶淘汰（访问 token 最长 2h + 配置宽松量）。
   */
  async revokeAccessToken(
    jti: string,
    userId: string,
    accessExpiresAt: Date,
  ): Promise<void> {
    if (accessExpiresAt.getTime() <= Date.now()) {
      return;
    }

    await this.revocations.upsert(
      {
        jti,
        userId,
        expiresAt: accessExpiresAt,
      },
      { conflictPaths: ['jti'] },
    );

    if (this.bloomModuleDisabled) {
      return;
    }

    const bucketKey = this.bloomBucketKey(new Date());
    try {
      await this.redis.call('BF.ADD', bucketKey, jti);
      await this.redis.expire(bucketKey, this.bloomBucketTtlSeconds);
    } catch (err) {
      const msg = (err as Error).message ?? String(err);
      if (this.isBloomModuleMissingError(msg)) {
        this.bloomModuleDisabled = true;
        this.logger.warn(
          'Redis 未启用 RedisBloom（BF.ADD 不可用），access 撤销仅依赖数据库',
        );
        return;
      }
      this.logger.warn(
        `BF.ADD 失败（数据库已记录撤销，验签仍安全）：${msg}`,
      );
    }
  }

  /**
   * 是否已被撤销（登出黑名单）。
   *
   * - Bloom 可用：多分桶 `BF.EXISTS` 任一为真 → **再查库**（`jti` + `expiresAt > now()`）；
   * - 全分桶为假 → **直接返回 false**（无假阴性，避免每笔请求打 DB）；
   * - Bloom 不可用：退化为仅数据库。
   */
  async isAccessBlacklisted(jti: string): Promise<boolean> {
    if (!this.bloomModuleDisabled) {
      const keys = this.recentBloomBucketKeys(this.bloomBucketLookback);
      let maybe = false;

      for (const key of keys) {
        try {
          const exists = Number(await this.redis.call('BF.EXISTS', key, jti));
          if (exists === 1) {
            maybe = true;
            break;
          }
        } catch (err) {
          const msg = (err as Error).message ?? String(err);
          if (this.isBloomModuleMissingError(msg)) {
            this.bloomModuleDisabled = true;
            this.logger.warn(
              'Redis 未启用 RedisBloom（BF.EXISTS 不可用），access 撤销校验退化为数据库',
            );
            break;
          }
          this.logger.error(`BF.EXISTS 异常，降级数据库校验：${msg}`);
          return this.isRevokedInDb(jti);
        }
      }

      if (!this.bloomModuleDisabled && !maybe) {
        return false;
      }
      if (!this.bloomModuleDisabled && maybe) {
        return this.isRevokedInDb(jti);
      }
    }

    return this.isRevokedInDb(jti);
  }

  private async isRevokedInDb(jti: string): Promise<boolean> {
    const row = await this.revocations.findOne({
      where: {
        jti,
        expiresAt: MoreThan(new Date()),
      },
    });
    return !!row;
  }

  // ---------- wechat session_key ----------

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

  // ---------- helpers ----------

  private bloomBucketKey(d: Date): string {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    const h = String(d.getUTCHours()).padStart(2, '0');
    return `${AuthTokenStore.ACCESS_BLOOM_PREFIX}:${y}${m}${day}${h}`;
  }

  /** 从当前时刻起向前回溯 N 个整点小时（UTC），覆盖 access 最长存活 + 时钟误差 */
  private recentBloomBucketKeys(count: number): string[] {
    const keys: string[] = [];
    const now = Date.now();
    for (let i = 0; i < count; i++) {
      keys.push(this.bloomBucketKey(new Date(now - i * 3600 * 1000)));
    }
    return keys;
  }

  private isBloomModuleMissingError(message: string): boolean {
    const m = message.toLowerCase();
    return (
      m.includes('unknown command') ||
      m.includes('bf.add') ||
      m.includes('bf.exists') ||
      m.includes('redisbloom') ||
      m.includes('module')
    );
  }
}
