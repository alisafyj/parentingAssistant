import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'crypto';

/**
 * 应用级字段加密服务
 *
 * 用途：
 * - 对 PII（如手机号）字段做对称加密入库（PRD 12.5「明文加密存储」）；
 * - 同时提供 SHA-256(value + pepper) 哈希，用于「不可逆检索」。
 *
 * 算法：AES-256-GCM
 * 存储格式：base64(iv).base64(authTag).base64(ciphertext)
 *           - IV 每次随机 12 字节
 *           - authTag 16 字节
 *           - 校验失败立即抛 InternalServerErrorException
 */
@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly key: Buffer;
  private readonly pepper: string;

  /** AES-256-GCM 推荐 IV 长度 12 字节 */
  private static readonly IV_LENGTH = 12;
  /** GCM 认证标签长度 16 字节 */
  private static readonly AUTH_TAG_LENGTH = 16;

  constructor(private readonly config: ConfigService) {
    const rawKey = this.config.get<string>('APP_ENCRYPTION_KEY');
    if (!rawKey) {
      throw new Error(
        'APP_ENCRYPTION_KEY 未配置，无法初始化字段加密服务',
      );
    }
    const keyBuf = Buffer.from(rawKey, 'hex');
    if (keyBuf.length !== 32) {
      throw new Error(
        'APP_ENCRYPTION_KEY 必须是 64 个 hex 字符（即 32 字节）',
      );
    }
    this.key = keyBuf;
    this.pepper = this.config.get<string>('APP_ENCRYPTION_HASH_PEPPER') ?? '';
  }

  /** 加密任意字符串，返回 base64 三段格式 */
  encrypt(plaintext: string): string {
    const iv = randomBytes(EncryptionService.IV_LENGTH);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('base64')}.${authTag.toString(
      'base64',
    )}.${encrypted.toString('base64')}`;
  }

  /** 解密；任何异常都被收敛为 500，不暴露内部信息 */
  decrypt(ciphertext: string): string {
    try {
      const [ivB64, tagB64, dataB64] = ciphertext.split('.');
      if (!ivB64 || !tagB64 || !dataB64) {
        throw new Error('密文格式错误');
      }
      const iv = Buffer.from(ivB64, 'base64');
      const authTag = Buffer.from(tagB64, 'base64');
      const data = Buffer.from(dataB64, 'base64');
      const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
      return decrypted.toString('utf8');
    } catch (err) {
      this.logger.error('字段解密失败（详细原因不外发）');
      throw new InternalServerErrorException('字段解密失败');
    }
  }

  /**
   * 不可逆哈希，用于检索/去重。
   * 注意：相同 value + pepper 始终得到相同结果，便于唯一索引。
   */
  hash(value: string): string {
    return createHash('sha256').update(`${this.pepper}:${value}`).digest('hex');
  }
}
