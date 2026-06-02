/**
 * 从 content/health-schedule/definitions.json 导入标准库
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { HealthScheduleDefinition } from './entities/health-schedule-definition.entity';
import { HealthScheduleDefinitionStatus } from './enums/health-schedule-definition-status.enum';
import { HealthScheduleType } from './enums/health-schedule-type.enum';
import { VaccineClass } from './enums/vaccine-class.enum';

interface DefinitionSeedRow {
  code: string;
  scheduleType: string;
  name: string;
  doseLabel?: string | null;
  vaccineClass?: string | null;
  defaultSelected?: boolean;
  recommendedDayOffset: number;
  minDayOffset?: number | null;
  maxDayOffset?: number | null;
  dependsOnCode?: string | null;
  minIntervalDays?: number | null;
  tips?: string | null;
  planGroup?: string | null;
  planRole?: string | null;
  isRecurring?: boolean;
  sortOrder?: number;
  status?: string;
  sourceRef?: string | null;
}

@Injectable()
export class HealthScheduleDefinitionsSeedService implements OnModuleInit {
  private readonly logger = new Logger(HealthScheduleDefinitionsSeedService.name);

  constructor(
    @InjectRepository(HealthScheduleDefinition)
    private readonly defRepo: Repository<HealthScheduleDefinition>,
  ) {}

  async onModuleInit(): Promise<void> {
    const filePath = path.join(
      process.cwd(),
      'content/health-schedule/definitions.json',
    );
    if (!fs.existsSync(filePath)) {
      this.logger.warn(`未找到健康日程种子文件: ${filePath}`);
      return;
    }

    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as {
      definitions: DefinitionSeedRow[];
    };

    let inserted = 0;
    let updated = 0;

    for (const row of raw.definitions) {
      const existing = await this.defRepo.findOne({ where: { code: row.code } });
      const payload: Partial<HealthScheduleDefinition> = {
        code: row.code,
        scheduleType: row.scheduleType as HealthScheduleType,
        name: row.name,
        doseLabel: row.doseLabel ?? null,
        vaccineClass: row.vaccineClass
          ? (row.vaccineClass as VaccineClass)
          : null,
        defaultSelected: row.defaultSelected ?? true,
        recommendedDayOffset: row.recommendedDayOffset,
        minDayOffset: row.minDayOffset ?? null,
        maxDayOffset: row.maxDayOffset ?? null,
        dependsOnCode: row.dependsOnCode ?? null,
        minIntervalDays: row.minIntervalDays ?? null,
        tips: row.tips ?? null,
        planGroup: row.planGroup ?? null,
        planRole: row.planRole ?? null,
        isRecurring: row.isRecurring ?? false,
        sortOrder: row.sortOrder ?? 0,
        status:
          row.status === 'inactive'
            ? HealthScheduleDefinitionStatus.INACTIVE
            : HealthScheduleDefinitionStatus.ACTIVE,
        sourceRef: row.sourceRef ?? null,
      };

      if (existing) {
        await this.defRepo.update(existing.id, payload);
        updated += 1;
      } else {
        await this.defRepo.save(this.defRepo.create(payload));
        inserted += 1;
      }
    }

    this.logger.log(
      `健康日程标准库同步完成：新增 ${inserted} 条，更新 ${updated} 条`,
    );
  }
}
