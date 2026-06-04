import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { RedisService } from '../redis/redis.service';
import { CreateBabyDto } from './dto/create-baby.dto';
import { UpdateBabyDto } from './dto/update-baby.dto';
import { BabyMemberRole } from './enums/baby-member-role.enum';
import { BabyProfileMode } from './enums/baby-profile-mode.enum';
import { BabyMember } from './entities/baby-member.entity';
import { Baby } from './entities/baby.entity';
import { MAX_BABY_COUNT_PER_USER } from './constants/baby-limit.constant';
import { findBornActivityRecordTypes } from './baby-born-record.util';
import {
  buildBabyDueFields,
  resolveBabyProfileMode,
} from './baby-profile.util';
import { computeDueDateStatus } from '../../common/utils/due-date.util';
import { HealthScheduleService } from '../health-schedule/health-schedule.service';

/** GET /baby/:id/week-age 响应体（由全局拦截器再包一层信封） */
export interface BabyWeekAgeView {
  babyId: string;
  profileMode: BabyProfileMode;
  /** 已出生：出生后周龄；预产期：当前孕周 */
  weekNumber: number;
  /** 已出生：周内第几天；预产期：孕周内第几天 */
  dayInWeek: number;
  daysSinceBirth: number;
  daysUntilDue?: number | null;
  pregnancyWeek?: number | null;
  dueAgeLabel?: string | null;
}

/** POST /baby 单条结果的精简视图 */
export interface BabyCreatedItem {
  id: string;
  name: string;
}

/** POST /baby 成功载荷 */
export interface CreateBabyProfilesResult {
  babies: BabyCreatedItem[];
}

export interface BabyListItem {
  id: string;
  name: string;
  gender: Baby['gender'];
  birthDate?: string | null;
  expectedDate?: string | null;
  avatarUrl?: string | null;
  feedingType?: Baby['feedingType'] | null;
  allergyInfo?: string | null;
  role?: BabyMemberRole;
  profileMode?: BabyProfileMode;
  daysUntilDue?: number | null;
  overdueDays?: number | null;
  pregnancyWeek?: number | null;
  isOverdueWarning?: boolean;
  dueAgeLabel?: string | null;
}

export interface BabyProfileView extends BabyListItem {
  feedingType?: Baby['feedingType'] | null;
  allergyInfo?: string | null;
}

@Injectable()
export class BabyService {
  private static readonly BABY_LIST_CACHE_TTL_SECONDS = 300;

  constructor(
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
    @InjectRepository(Baby)
    private readonly babyRepo: Repository<Baby>,
    @InjectRepository(BabyMember)
    private readonly memberRepo: Repository<BabyMember>,
    @Inject(forwardRef(() => HealthScheduleService))
    private readonly healthScheduleService: HealthScheduleService,
  ) {}

  /**
   * 校验当前用户是否可访问该宝宝（创建者或 baby_member），再返回周龄。
   */
  async getWeekAgeForUser(
    babyId: string,
    userId: string,
  ): Promise<BabyWeekAgeView> {
    const baby = await this.babyRepo.findOne({
      where: { id: babyId },
    });

    if (!baby) {
      throw new BusinessException(404, '宝宝不存在');
    }

    const isMember = await this.memberRepo.exist({
      where: { babyId, userId },
    });
    const isCreator = baby.createdBy === userId;
    if (!isMember && !isCreator) {
      throw new BusinessException(403, '无权查看该宝宝档案');
    }

    if (!baby.birthDate) {
      if (!baby.expectedDate) {
        throw new BusinessException(
          400,
          '宝宝档案缺少出生日期或预产期，无法计算周龄',
        );
      }
      const dueFields = buildBabyDueFields(baby);
      const status = computeDueDateStatus(baby.expectedDate);
      const pregnancyWeek = status.pregnancyWeek;
      const weekNumber = pregnancyWeek ?? 1;
      return {
        babyId: baby.id,
        profileMode: BabyProfileMode.DUE,
        weekNumber,
        dayInWeek: status.pregnancyDayInWeek ?? 0,
        daysSinceBirth: 0,
        daysUntilDue: dueFields.daysUntilDue,
        pregnancyWeek,
        dueAgeLabel: dueFields.dueAgeLabel,
      };
    }

    const { weekNumber, dayInWeek, daysSinceBirth } = computeWeekAge(
      baby.birthDate,
    );

    return {
      babyId: baby.id,
      profileMode: BabyProfileMode.BORN,
      weekNumber,
      dayInWeek,
      daysSinceBirth,
    };
  }

  /**
   * 建档：每笔宝宝写 `babies` + 当前用户的 `baby_members`（Owner），事务保证原子性。
   * 来源：PRD 2.2 / mermaid `用户微信登录与宝宝创建流程`。
   */
  async createProfiles(
    userId: string,
    dto: CreateBabyDto,
  ): Promise<CreateBabyProfilesResult> {
    this.validateCreateDates(dto);

    const ownedCount = await this.babyRepo.count({
      where: { createdBy: userId },
    });
    if (ownedCount + dto.babies.length > MAX_BABY_COUNT_PER_USER) {
      throw new BusinessException(
        400,
        `最多可管理 ${MAX_BABY_COUNT_PER_USER} 个宝宝`,
      );
    }

    const result = await this.dataSource.transaction(async (manager) => {
      const babies: BabyCreatedItem[] = [];

      for (const nick of dto.babies) {
        const entity = manager.create(Baby, {
          name: nick.name,
          birthDate:
            dto.mode === BabyProfileMode.BORN ? dto.birthDate ?? null : null,
          expectedDate:
            dto.mode === BabyProfileMode.DUE ? dto.expectedDate ?? null : null,
          gender: dto.gender,
          feedingType: dto.feedingType ?? null,
          allergyInfo: dto.allergyInfo ?? null,
          createdBy: userId,
        });
        const saved = await manager.save(Baby, entity);

        const member = manager.create(BabyMember, {
          babyId: saved.id,
          userId,
          role: BabyMemberRole.OWNER,
          permissions: null,
        });
        await manager.save(BabyMember, member);

        babies.push({ id: saved.id, name: saved.name });
      }

      return { babies };
    });

    await this.invalidateUserBabiesCache(userId);

    if (dto.mode === BabyProfileMode.BORN && dto.birthDate) {
      for (const item of result.babies) {
        await this.healthScheduleService.ensureScheduleForBaby(
          item.id,
          dto.birthDate,
        );
      }
    }

    return result;
  }

  /** 获取单个宝宝完整档案（含喂养方式、过敏史），供编辑页回填 */
  async getProfileForUser(
    babyId: string,
    userId: string,
  ): Promise<BabyProfileView> {
    const baby = await this.assertUserCanAccessBaby(babyId, userId);
    const member = await this.memberRepo.findOne({
      where: { babyId, userId },
    });
    const role =
      baby.createdBy === userId
        ? BabyMemberRole.OWNER
        : member?.role;
    return BabyService.toProfileView(baby, role);
  }

  /** 当前用户可访问的宝宝列表：首页进入时优先读取此接口 */
  async listForUser(userId: string): Promise<BabyListItem[]> {
    const cacheKey = BabyService.userBabiesCacheKey(userId);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as BabyListItem[];
      } catch {
        await this.redis.del(cacheKey);
      }
    }

    const members = await this.memberRepo.find({
      where: { userId },
      relations: ['baby'],
      order: { joinedAt: 'ASC' },
    });

    const babies = members
      .filter((member) => Boolean(member.baby))
      .map((member) =>
        BabyService.toListItem(member.baby!, member.role),
      );

    await this.redis.setex(
      cacheKey,
      BabyService.BABY_LIST_CACHE_TTL_SECONDS,
      JSON.stringify(babies),
    );

    return babies;
  }

  /**
   * 编辑宝宝档案。
   *
   * P0 仅允许 Owner 修改，避免家人/看护者误改生日导致周龄归属全局变化。
   */
  async updateProfile(
    userId: string,
    babyId: string,
    dto: UpdateBabyDto,
  ): Promise<BabyProfileView> {
    const baby = await this.babyRepo.findOne({ where: { id: babyId } });
    if (!baby) {
      throw new BusinessException(404, '宝宝不存在');
    }

    const member = await this.memberRepo.findOne({
      where: { babyId, userId },
    });
    const isOwner =
      baby.createdBy === userId || member?.role === BabyMemberRole.OWNER;
    if (!isOwner) {
      throw new BusinessException(403, '仅宝宝档案拥有者可编辑');
    }

    const previousMode = resolveBabyProfileMode(baby);
    const previousBirthDate = baby.birthDate;

    if (dto.name !== undefined) {
      baby.name = dto.name;
    }
    if (dto.gender !== undefined) {
      baby.gender = dto.gender;
    }
    if (dto.birthDate !== undefined) {
      baby.birthDate = BabyService.normalizeNullableString(dto.birthDate);
    }
    if (dto.expectedDate !== undefined) {
      baby.expectedDate = BabyService.normalizeNullableString(dto.expectedDate);
    }
    if (dto.feedingType !== undefined) {
      baby.feedingType = dto.feedingType;
    }
    if (dto.allergyInfo !== undefined) {
      baby.allergyInfo = BabyService.normalizeNullableString(dto.allergyInfo);
    }
    if (dto.avatarUrl !== undefined) {
      baby.avatarUrl = BabyService.normalizeNullableString(dto.avatarUrl);
    }

    if (
      previousMode === BabyProfileMode.DUE &&
      dto.birthDate !== undefined &&
      baby.birthDate &&
      dto.expectedDate === undefined
    ) {
      baby.expectedDate = null;
    }

    await this.assertProfileModeTransition(baby, previousMode);
    BabyService.validateProfileDates(baby.birthDate, baby.expectedDate, {
      allowPastDueDate: true,
    });
    const saved = await this.babyRepo.save(baby);
    await this.invalidateUserBabiesCache(userId);
    const nextMode = resolveBabyProfileMode(saved);
    if (previousMode !== nextMode) {
      await this.invalidateBabyContentCaches(saved.id);
    }
    if (saved.birthDate && saved.birthDate !== previousBirthDate) {
      await this.invalidateBabyContentCaches(saved.id);
      await this.healthScheduleService.ensureScheduleForBaby(
        saved.id,
        saved.birthDate,
      );
    }

    return BabyService.toProfileView(saved, BabyMemberRole.OWNER);
  }

  /** 上传头像后立即写入数据库并清理列表缓存 */
  async updateAvatarUrl(
    userId: string,
    babyId: string,
    avatarUrl: string,
  ): Promise<BabyProfileView> {
    const baby = await this.babyRepo.findOne({ where: { id: babyId } });
    if (!baby) {
      throw new BusinessException(404, '宝宝不存在');
    }

    const member = await this.memberRepo.findOne({
      where: { babyId, userId },
    });
    const isOwner =
      baby.createdBy === userId || member?.role === BabyMemberRole.OWNER;
    if (!isOwner) {
      throw new BusinessException(403, '仅宝宝档案拥有者可更换头像');
    }

    baby.avatarUrl = avatarUrl;
    const saved = await this.babyRepo.save(baby);
    await this.invalidateUserBabiesCache(userId);

    return BabyService.toProfileView(saved, BabyMemberRole.OWNER);
  }

  async assertUserCanAccessBaby(babyId: string, userId: string): Promise<Baby> {
    const baby = await this.babyRepo.findOne({ where: { id: babyId } });
    if (!baby) {
      throw new BusinessException(404, '宝宝不存在');
    }

    const isMember = await this.memberRepo.exist({
      where: { babyId, userId },
    });
    const isCreator = baby.createdBy === userId;
    if (!isMember && !isCreator) {
      throw new BusinessException(403, '无权查看该宝宝档案');
    }

    return baby;
  }

  async getDefaultBabyForUser(userId: string): Promise<Baby> {
    const babies = await this.listForUser(userId);
    const first = babies[0];
    if (!first) {
      throw new BusinessException(404, '请先创建宝宝档案');
    }
    return this.assertUserCanAccessBaby(first.id, userId);
  }

  /** 宝宝模式切换后清理各模块 Redis 缓存 */
  async invalidateBabyContentCaches(babyId: string): Promise<void> {
    const patterns = [
      `baby:${babyId}:home_dashboard:*`,
      `baby:${babyId}:weekly_plan:*`,
      `baby:${babyId}:solid_food_weekly_plan:*`,
      `baby:${babyId}:feed_summary:*`,
    ];
    for (const pattern of patterns) {
      const keys = await this.redis.raw().keys(pattern);
      if (keys.length > 0) {
        await this.redis.raw().del(...keys);
      }
    }
  }

  private async invalidateUserBabiesCache(userId: string): Promise<void> {
    await this.redis.del(BabyService.userBabiesCacheKey(userId));
  }

  private static toListItem(baby: Baby, role?: BabyMemberRole): BabyListItem {
    const dueFields = buildBabyDueFields(baby);
    return {
      id: baby.id,
      name: baby.name,
      gender: baby.gender,
      birthDate: baby.birthDate ?? null,
      expectedDate: baby.expectedDate ?? null,
      avatarUrl: baby.avatarUrl ?? null,
      feedingType: baby.feedingType ?? null,
      allergyInfo: baby.allergyInfo ?? null,
      role,
      profileMode: dueFields.profileMode,
      daysUntilDue: dueFields.daysUntilDue,
      overdueDays: dueFields.overdueDays,
      pregnancyWeek: dueFields.pregnancyWeek,
      isOverdueWarning: dueFields.isOverdueWarning,
      dueAgeLabel: dueFields.dueAgeLabel,
    };
  }

  private static toProfileView(
    baby: Baby,
    role?: BabyMemberRole,
  ): BabyProfileView {
    return BabyService.toListItem(baby, role);
  }

  private async assertProfileModeTransition(
    baby: Baby,
    previousMode: BabyProfileMode,
  ): Promise<void> {
    const wasBorn = previousMode === BabyProfileMode.BORN;
    const willBeBorn = Boolean(baby.birthDate);
    const willBeDue = !willBeBorn && Boolean(baby.expectedDate);
    const nextBirthDate = baby.birthDate;

    if (wasBorn && willBeDue) {
      const check = await findBornActivityRecordTypes(this.dataSource, baby.id);
      if (check.hasRecords) {
        throw new BusinessException(
          400,
          `宝宝已有出生后记录（${check.types.join('、')}），无法切换为预产期模式`,
        );
      }
    }

    if (!wasBorn && willBeBorn && nextBirthDate) {
      const birthMs = BabyService.parseLocalYmdToStartMs(nextBirthDate);
      const todayMs = BabyService.startOfLocalTodayMs();
      if (birthMs > todayMs) {
        throw new BusinessException(400, '出生日期不能晚于今天');
      }
    }

  }

  /** 校验模式与日期字段一致性（预产期不得早于服务器「今天」） */
  private validateCreateDates(dto: CreateBabyDto): void {
    if (dto.mode === BabyProfileMode.BORN) {
      if (!dto.birthDate) {
        throw new BusinessException(400, '已出生模式须填写 birthDate');
      }
      if (
        dto.expectedDate !== undefined &&
        dto.expectedDate !== null &&
        dto.expectedDate !== ''
      ) {
        throw new BusinessException(400, '已出生模式请勿传 expectedDate');
      }
      return;
    }

    if (dto.mode === BabyProfileMode.DUE) {
      if (!dto.expectedDate) {
        throw new BusinessException(400, '预产期模式须填写 expectedDate');
      }
      if (
        dto.birthDate !== undefined &&
        dto.birthDate !== null &&
        dto.birthDate !== ''
      ) {
        throw new BusinessException(400, '预产期模式请勿传 birthDate');
      }

      const dueMs = BabyService.parseLocalYmdToStartMs(dto.expectedDate);
      const todayMs = BabyService.startOfLocalTodayMs();
      if (dueMs < todayMs) {
        throw new BusinessException(400, '预产期不得早于今天');
      }
    }
  }

  private static parseLocalYmdToStartMs(ymd: string): number {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
    if (!m) {
      throw new BusinessException(400, `日期格式须为 YYYY-MM-DD`);
    }
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    return new Date(y, mo - 1, d).setHours(0, 0, 0, 0);
  }

  private static startOfLocalTodayMs(): number {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).setHours(
      0,
      0,
      0,
      0,
    );
  }

  private static validateProfileDates(
    birthDate?: string | null,
    expectedDate?: string | null,
    options?: { allowPastDueDate?: boolean },
  ): void {
    if (!birthDate && !expectedDate) {
      throw new BusinessException(400, '请填写出生日期或预产期');
    }

    if (birthDate && expectedDate) {
      throw new BusinessException(400, '出生日期和预产期不能同时填写');
    }

    if (!birthDate && expectedDate && !options?.allowPastDueDate) {
      const dueMs = BabyService.parseLocalYmdToStartMs(expectedDate);
      const todayMs = BabyService.startOfLocalTodayMs();
      if (dueMs < todayMs) {
        throw new BusinessException(400, '预产期不得早于今天');
      }
    }
  }

  private static normalizeNullableString(value: string | null): string | null {
    if (value === null) {
      return null;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  private static userBabiesCacheKey(userId: string): string {
    return `user:${userId}:babies:v2`;
  }
}
