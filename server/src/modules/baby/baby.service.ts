import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyMember } from './entities/baby-member.entity';
import { Baby } from './entities/baby.entity';

/** GET /baby/:id/week-age 响应体（由全局拦截器再包一层信封） */
export interface BabyWeekAgeView {
  babyId: string;
  weekNumber: number;
  dayInWeek: number;
  daysSinceBirth: number;
}

@Injectable()
export class BabyService {
  constructor(
    @InjectRepository(Baby)
    private readonly babyRepo: Repository<Baby>,
    @InjectRepository(BabyMember)
    private readonly memberRepo: Repository<BabyMember>,
  ) {}

  /**
   * 校验当前用户是否可访问该宝宝（创建者或 baby_member），再返回周龄。
   */
  async getWeekAgeForUser(babyId: string, userId: string): Promise<BabyWeekAgeView> {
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
      throw new BusinessException(400, '宝宝尚未出生或未录入出生日期，无法计算周龄');
    }

    const { weekNumber, dayInWeek, daysSinceBirth } = computeWeekAge(
      baby.birthDate,
    );

    return {
      babyId: baby.id,
      weekNumber,
      dayInWeek,
      daysSinceBirth,
    };
  }
}
