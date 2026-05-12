import { ConfigService } from '@nestjs/config';

/**
 * 解析环境变量中的布尔开关（.env 中均为字符串）。
 */
export function envFlagTrue(config: ConfigService, key: string): boolean {
  const v = config.get<string>(key);
  if (v === undefined || v === '') {
    return false;
  }
  return ['true', '1', 'yes'].includes(v.trim().toLowerCase());
}

/**
 * 由 DATABASE_SSL 推导 TypeORM 的 `ssl` 选项。
 * - false：本地 Docker / 无 TLS；
 * - true：常见于云库，先用 `rejectUnauthorized: false` 便于联调（生产建议改为受信 CA）。
 */
export function typeOrmSslOption(
  config: ConfigService,
): boolean | { rejectUnauthorized: boolean } {
  return envFlagTrue(config, 'DATABASE_SSL')
    ? { rejectUnauthorized: false }
    : false;
}
