import { AccessTokenRevocation } from '../auth/entities/access-token-revocation.entity';
import { AiSession } from '../ai/entities/ai-session.entity';
import { BabyMember } from '../baby/entities/baby-member.entity';
import { Baby } from '../baby/entities/baby.entity';
import { BabyMilestone } from '../education/entities/baby-milestone.entity';
import { GameLog } from '../education/entities/game-log.entity';
import { Plan } from '../education/entities/plan.entity';
import { Invitation } from '../invitation/entities/invitation.entity';
import { User } from './entities/user.entity';
import { UserService } from './user.service';

describe('UserService', () => {
  it('注销账户时按依赖顺序删除用户相关数据并清理缓存', async () => {
    const userRepo = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };
    const encryption = {
      hash: jest.fn(),
      encrypt: jest.fn(),
    };
    const deleteMock = jest.fn();
    const executeMock = jest.fn();
    const manager = {
      find: jest.fn().mockResolvedValue([{ id: 'baby-1' }]),
      delete: deleteMock,
      createQueryBuilder: jest.fn(() => ({
        delete: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: executeMock,
      })),
    };
    const dataSource = {
      transaction: jest.fn(async (callback) => callback(manager)),
    };
    const redis = { del: jest.fn() };

    const service = new UserService(
      userRepo as never,
      encryption as never,
      dataSource as never,
      redis as never,
    );

    await service.deleteAccount('user-id');

    expect(deleteMock).toHaveBeenCalledWith(GameLog, { userId: 'user-id' });
    expect(deleteMock).toHaveBeenCalledWith(BabyMilestone, {
      recordedBy: 'user-id',
    });
    expect(deleteMock).toHaveBeenCalledWith(Plan, { creatorId: 'user-id' });
    expect(deleteMock).toHaveBeenCalledWith(Invitation, {
      inviterId: 'user-id',
    });
    expect(deleteMock).toHaveBeenCalledWith(AiSession, { userId: 'user-id' });
    expect(deleteMock).toHaveBeenCalledWith(AccessTokenRevocation, {
      userId: 'user-id',
    });
    expect(deleteMock).toHaveBeenCalledWith(BabyMember, { userId: 'user-id' });
    expect(manager.createQueryBuilder).toHaveBeenCalled();
    expect(deleteMock).toHaveBeenCalledWith(User, { id: 'user-id' });
    expect(redis.del).toHaveBeenCalledWith('user:user-id:babies:v2');
  });

  it('没有自建宝宝时也能完成注销', async () => {
    const manager = {
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    const service = new UserService(
      {} as never,
      {} as never,
      { transaction: jest.fn(async (callback) => callback(manager)) } as never,
      { del: jest.fn() } as never,
    );

    await service.deleteAccount('user-id');

    expect(manager.createQueryBuilder).not.toHaveBeenCalled();
    expect(manager.delete).toHaveBeenCalledWith(User, { id: 'user-id' });
  });
});
