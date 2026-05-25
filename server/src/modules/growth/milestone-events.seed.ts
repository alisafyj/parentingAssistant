/**
 * 里程碑定义种子写入服务。
 *
 * 使用 milestoneCode 幂等 upsert，避免后续补种子时重复插入。
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MilestoneEvent } from '../education/entities/milestone-event.entity';
import {
  MILESTONE_EVENT_SEED_ROWS,
  MILESTONE_EVENT_SEED_STATUS,
} from './data/milestone-events.seed';

@Injectable()
export class MilestoneEventsSeedService implements OnModuleInit {
  private readonly logger = new Logger(MilestoneEventsSeedService.name);

  constructor(
    @InjectRepository(MilestoneEvent)
    private readonly milestoneRepo: Repository<MilestoneEvent>,
  ) {}

  async onModuleInit(): Promise<void> {
    let createdCount = 0;

    for (const row of MILESTONE_EVENT_SEED_ROWS) {
      const existed = await this.milestoneRepo.findOne({
        where: { milestoneCode: row.milestoneCode },
      });
      if (existed) {
        continue;
      }

      await this.milestoneRepo.save(
        this.milestoneRepo.create({
          ...row,
          status: MILESTONE_EVENT_SEED_STATUS,
        }),
      );
      createdCount += 1;
    }

    if (createdCount > 0) {
      this.logger.log(`已写入 ${createdCount} 条里程碑定义种子数据`);
    }
  }
}
