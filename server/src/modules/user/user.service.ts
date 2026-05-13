import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { User } from './entities/user.entity';

/**
 * 微信登录场景下的用户写入参数。
 * 注意：此处的 `phone` 是 **解密后** 的明文，仅在内存中存在，
 *      不得落地任何日志、监控、缓存。
 */
export interface WeChatLoginUpsertInput {
  openid: string;
  unionid?: string | null;
  nickname?: string | null;
  avatarUrl?: string | null;
  /** 微信手机号明文（解密后） */
  phone?: string | null;
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly encryption: EncryptionService,
  ) {}

  /** 按主键查询 */
  findById(userId: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id: userId } });
  }

  /** 按 openid 查询（登录主路径） */
  findByOpenid(openid: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { openid } });
  }

  /**
   * 微信登录核心写入逻辑：openid 存在则更新登录信息，不存在则建档。
   * 仅当传入明文 phone（一般来自微信手机号解密）时更新 phoneHash / phoneEncrypted；
   * 未传 phone 时**不覆盖**库内已有手机号，便于「先 code 登录、后续再补绑手机」。
   */
  async upsertFromWeChat(input: WeChatLoginUpsertInput): Promise<User> {
    let user = await this.findByOpenid(input.openid);

    if (!user) {
      user = this.userRepo.create({
        openid: input.openid,
      });
    }

    if (input.unionid) user.unionid = input.unionid;
    if (input.nickname !== undefined) user.nickname = input.nickname;
    if (input.avatarUrl !== undefined) user.avatarUrl = input.avatarUrl;

    if (input.phone) {
      user.phoneHash = this.encryption.hash(input.phone);
      user.phoneEncrypted = this.encryption.encrypt(input.phone);
    }

    user.lastLoginAt = new Date();

    return this.userRepo.save(user);
  }
}
