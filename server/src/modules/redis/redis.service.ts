import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Redis 服务封装
 *
 * 设计原则：
 * - 单例连接（@Global RedisModule 注入），避免 ioredis 在多模块下重复建连；
 * - 仅暴露业务真正用到的方法（get/setex/del/exists/setnxex），其余调用统一走 raw()；
 * - 所有 key 由业务侧自行拼接，不在此处做隐式前缀，避免污染调用方语义。
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client!: Redis;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    this.client = new Redis({
      host: this.config.get<string>('REDIS_HOST', '127.0.0.1'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get<string>('REDIS_PASSWORD') || undefined,
      db: this.config.get<number>('REDIS_DB', 0),
      lazyConnect: false,
      maxRetriesPerRequest: 3,
    });
    this.client.on('error', (err) => {
      this.logger.error(`Redis 连接异常：${err.message}`);
    });
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit().catch(() => undefined);
    }
  }

  /** 取得底层 ioredis 实例（高级场景使用） */
  raw(): Redis {
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  /** 设置 key 并附带秒级过期 */
  async setex(key: string, ttlSeconds: number, value: string): Promise<void> {
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  /** 仅在 key 不存在时写入（NX + EX 原子组合） */
  async setnxex(
    key: string,
    ttlSeconds: number,
    value: string,
  ): Promise<boolean> {
    const result = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }

  /**
   * 执行任意 Redis 命令（用于 RedisBloom `BF.*` 等扩展命令）。
   * 调用方需自行处理返回类型与模块不存在时的异常。
   */
  call(
    command: string,
    ...args: (string | Buffer | number)[]
  ): Promise<unknown> {
    /* RedisBloom 等扩展命令；ioredis 类型定义未覆盖全部 argv */
    return this.client.call(command, ...(args as [string, ...string[]]));
  }

  /** 为已有 key 设置过期秒数 */
  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.client.expire(key, ttlSeconds);
  }
}
