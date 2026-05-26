import { BusinessException } from '../../common/exceptions/business.exception';
import { BabyService } from './baby.service';
import { BabyMemberRole } from './enums/baby-member-role.enum';
import { Gender } from './enums/gender.enum';

describe('BabyService', () => {
  function createService() {
    const redis = { get: jest.fn(), setex: jest.fn(), del: jest.fn() };
    const babyRepo = {
      findOne: jest.fn(),
      save: jest.fn(async (value) => value),
    };
    const memberRepo = {
      findOne: jest.fn(),
      exist: jest.fn(),
      find: jest.fn(),
    };
    const service = new BabyService(
      {} as never,
      redis as never,
      babyRepo as never,
      memberRepo as never,
    );

    return { service, redis, babyRepo, memberRepo };
  }

  it('Owner 可以编辑宝宝档案并清理缓存', async () => {
    const { service, redis, babyRepo, memberRepo } = createService();
    babyRepo.findOne.mockResolvedValue({
      id: 'baby-id',
      name: '小汤圆',
      createdBy: 'user-id',
      gender: Gender.FEMALE,
      birthDate: '2026-03-01',
      expectedDate: null,
    });
    memberRepo.findOne.mockResolvedValue({
      role: BabyMemberRole.OWNER,
    });

    const result = await service.updateProfile('user-id', 'baby-id', {
      name: '小年糕',
      birthDate: '2026-03-02',
      expectedDate: null,
      avatarUrl: 'https://example.com/baby.png',
    });

    expect(result.name).toBe('小年糕');
    expect(result.birthDate).toBe('2026-03-02');
    expect(result.avatarUrl).toBe('https://example.com/baby.png');
    expect(babyRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '小年糕',
        birthDate: '2026-03-02',
      }),
    );
    expect(redis.del).toHaveBeenCalledWith('user:user-id:babies:v2');
  });

  it('Owner 上传头像后写入 avatarUrl 并清理缓存', async () => {
    const { service, redis, babyRepo, memberRepo } = createService();
    babyRepo.findOne.mockResolvedValue({
      id: 'baby-id',
      name: '小汤圆',
      createdBy: 'user-id',
      gender: Gender.FEMALE,
      birthDate: '2026-03-01',
      expectedDate: null,
      avatarUrl: null,
    });
    memberRepo.findOne.mockResolvedValue({
      role: BabyMemberRole.OWNER,
    });

    const result = await service.updateAvatarUrl(
      'user-id',
      'baby-id',
      'https://example.com/baby.png',
    );

    expect(result.avatarUrl).toBe('https://example.com/baby.png');
    expect(babyRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarUrl: 'https://example.com/baby.png',
      }),
    );
    expect(redis.del).toHaveBeenCalledWith('user:user-id:babies:v2');
  });

  it('非 Owner 不能编辑宝宝档案', async () => {
    const { service, babyRepo, memberRepo } = createService();
    babyRepo.findOne.mockResolvedValue({
      id: 'baby-id',
      name: '小汤圆',
      createdBy: 'owner-id',
      gender: Gender.FEMALE,
      birthDate: '2026-03-01',
    });
    memberRepo.findOne.mockResolvedValue({
      role: BabyMemberRole.FAMILY,
    });

    await expect(
      service.updateProfile('user-id', 'baby-id', { name: '小年糕' }),
    ).rejects.toThrow(BusinessException);
  });
});
