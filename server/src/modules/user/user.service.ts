import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { AccessTokenRevocation } from '../auth/entities/access-token-revocation.entity';
import { AiSession } from '../ai/entities/ai-session.entity';
import { BabyMember } from '../baby/entities/baby-member.entity';
import { Baby } from '../baby/entities/baby.entity';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { GameLog } from '../education/entities/game-log.entity';
import { Plan } from '../education/entities/plan.entity';
import { Invitation } from '../invitation/entities/invitation.entity';
import { RedisService } from '../redis/redis.service';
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
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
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

  /**
   * 彻底注销账户。
   *
   * 删除顺序先清理所有带 user_id 且 onDelete=RESTRICT 的行为记录，再删除用户创建的宝宝，
   * 最后删除用户自身，避免留下孤儿数据或触发外键限制。
   */
  async deleteAccount(userId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const ownedBabies = await manager.find(Baby, {
        where: { createdBy: userId },
        select: { id: true },
        withDeleted: true,
      });
      const ownedBabyIds = ownedBabies.map((baby) => baby.id);

      await manager.delete(GameLog, { userId });
      await manager.delete(BabyMilestone, { recordedBy: userId });
      await manager.delete(Plan, { creatorId: userId });
      await manager.delete(Invitation, { inviterId: userId });
      await manager.delete(AiSession, { userId });
      await manager.delete(AccessTokenRevocation, { userId });
      await manager.delete(BabyMember, { userId });

      if (ownedBabyIds.length > 0) {
        await manager
          .createQueryBuilder()
          .delete()
          .from(Baby)
          .where('id IN (:...ownedBabyIds)', { ownedBabyIds })
          .execute();
      }

      await manager.delete(User, { id: userId });
    });

    await this.redis.del(`user:${userId}:babies:v2`);
  }
}
