import { GrowthService } from './growth.service';

describe('GrowthService', () => {
  it('同日生长记录更新时保留 createdAt，避免响应序列化 500', async () => {
    const createdAt = new Date('2026-06-04T08:00:00.000Z');
    const babyService = {
      assertUserCanAccessBaby: jest.fn().mockResolvedValue({ id: 'baby-id' }),
    };
    const redis = {
      del: jest.fn().mockResolvedValue(undefined),
      raw: jest.fn(() => ({
        keys: jest.fn().mockResolvedValue([]),
        del: jest.fn().mockResolvedValue(undefined),
      })),
    };
    const growthRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 'record-id',
        babyId: 'baby-id',
        recordDate: '2026-06-04',
        weightKg: '6.80',
        heightCm: '64.20',
        headCircumCm: '41.10',
        note: '旧备注',
        createdAt,
      }),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => value),
    };

    const service = new GrowthService(
      babyService as never,
      {} as never,
      {} as never,
      redis as never,
      {} as never,
      {} as never,
      growthRepo as never,
    );

    const result = await service.createGrowthRecord('user-id', 'baby-id', {
      recordDate: '2026-06-04',
      weightKg: 6.9,
      note: '新备注',
    });

    expect(result).toEqual({
      id: 'record-id',
      recordDate: '2026-06-04',
      weightKg: 6.9,
      heightCm: 64.2,
      headCircumCm: 41.1,
      note: '新备注',
      createdAt: createdAt.toISOString(),
    });
    expect(growthRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'record-id', createdAt }),
    );
  });
});
