/**
 * 孕期 B 超记录：估重、百分位、CRUD
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import {
  computeDueDateStatus,
  type DueDateStatus,
} from '../../common/utils/due-date.util';
import { BabyService } from '../baby/baby.service';
import { Baby } from '../baby/entities/baby.entity';
import { UpsertPrenatalUltrasoundDto } from './dto/upsert-prenatal-ultrasound.dto';
import { PrenatalUltrasoundRecord } from './entities/prenatal-ultrasound-record.entity';
import {
  getReferenceWeightGrams,
  getStandardsMeta,
} from './utils/fetal-growth-standards.util';
import { formulaDisplayName } from './utils/fetal-weight.util';
import { parseLocalYmd } from './utils/growth-date.util';
import { computePrenatalUltrasoundMetrics } from './utils/prenatal-ultrasound-compute.util';
import { toNumberOrNull } from './utils/growth-format.util';

export interface PrenatalUltrasoundRecordView {
  id: string;
  examDate: string;
  pregnancyWeek: number;
  pregnancyDay: number;
  bpdMm: number | null;
  acMm: number | null;
  flMm: number | null;
  hcMm: number | null;
  efwGrams: number | null;
  efwPercentile: number | null;
  bpdPercentile: number | null;
  acPercentile: number | null;
  flPercentile: number | null;
  hcPercentile: number | null;
  formulaCode: string | null;
  formulaLabel: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrenatalGrowthDashboardSlice {
  pregnancyWeek: number;
  pregnancyDay: number;
  referenceWeight: {
    p10Grams: number;
    p50Grams: number;
    p90Grams: number;
  } | null;
  latestRecord: PrenatalUltrasoundRecordView | null;
  recordCount: number;
  standardsSource: string;
}

@Injectable()
export class PrenatalUltrasoundService {
  constructor(
    private readonly babyService: BabyService,
    @InjectRepository(PrenatalUltrasoundRecord)
    private readonly repo: Repository<PrenatalUltrasoundRecord>,
  ) {}

  async buildDashboardSlice(
    babyId: string,
    status: DueDateStatus,
  ): Promise<PrenatalGrowthDashboardSlice> {
    const pregnancyWeek = status.pregnancyWeek ?? 20;
    const pregnancyDay = status.pregnancyDayInWeek ?? 0;
    const referenceWeight = getReferenceWeightGrams(pregnancyWeek, pregnancyDay);
    const records = await this.repo.find({
      where: { babyId },
      order: { examDate: 'DESC' },
      take: 1,
    });
    const count = await this.repo.count({ where: { babyId } });
    const meta = getStandardsMeta();
    return {
      pregnancyWeek,
      pregnancyDay,
      referenceWeight,
      latestRecord: records[0]
        ? PrenatalUltrasoundService.toView(records[0])
        : null,
      recordCount: count,
      standardsSource: meta.sourceName,
    };
  }

  async listRecords(
    userId: string,
    babyId: string,
  ): Promise<PrenatalUltrasoundRecordView[]> {
    await this.assertPrenatalBaby(userId, babyId, false);
    const rows = await this.repo.find({
      where: { babyId },
      order: { examDate: 'DESC' },
    });
    return rows.map((row) => PrenatalUltrasoundService.toView(row));
  }

  async getRecord(
    userId: string,
    babyId: string,
    recordId: string,
  ): Promise<PrenatalUltrasoundRecordView> {
    await this.assertPrenatalBaby(userId, babyId, false);
    const row = await this.repo.findOne({ where: { id: recordId, babyId } });
    if (!row) {
      throw new BusinessException(404, 'B 超记录不存在');
    }
    return PrenatalUltrasoundService.toView(row);
  }

  async upsertRecord(
    userId: string,
    babyId: string,
    dto: UpsertPrenatalUltrasoundDto,
  ): Promise<PrenatalUltrasoundRecordView> {
    await this.assertPrenatalBaby(userId, babyId, true);
    this.assertHasBiometry(dto);

    const pregnancyDay = dto.pregnancyDay ?? 0;
    const computed = computePrenatalUltrasoundMetrics({
      pregnancyWeek: dto.pregnancyWeek,
      pregnancyDay,
      biometry: {
        bpdMm: dto.bpdMm,
        acMm: dto.acMm,
        flMm: dto.flMm,
        hcMm: dto.hcMm,
      },
    });

    const existed = await this.repo.findOne({
      where: { babyId, examDate: dto.examDate },
    });

    const saved = await this.repo.save(
      this.repo.create({
        id: existed?.id,
        babyId,
        createdBy: existed?.createdBy ?? userId,
        examDate: dto.examDate,
        pregnancyWeek: dto.pregnancyWeek,
        pregnancyDay,
        bpdMm: PrenatalUltrasoundService.toDecimal(dto.bpdMm),
        acMm: PrenatalUltrasoundService.toDecimal(dto.acMm),
        flMm: PrenatalUltrasoundService.toDecimal(dto.flMm),
        hcMm: PrenatalUltrasoundService.toDecimal(dto.hcMm),
        efwGrams: computed.efwGrams,
        efwPercentile: computed.efwPercentile,
        bpdPercentile: computed.bpdPercentile,
        acPercentile: computed.acPercentile,
        flPercentile: computed.flPercentile,
        hcPercentile: computed.hcPercentile,
        formulaCode: computed.formulaCode,
        note: dto.note?.trim() || null,
      }),
    );

    return PrenatalUltrasoundService.toView(saved);
  }

  async deleteRecord(
    userId: string,
    babyId: string,
    recordId: string,
  ): Promise<void> {
    await this.assertPrenatalBaby(userId, babyId, false);
    const row = await this.repo.findOne({ where: { id: recordId, babyId } });
    if (!row) {
      throw new BusinessException(404, 'B 超记录不存在');
    }
    await this.repo.delete(recordId);
  }

  /** 根据预产期与检查日推算默认孕周（用户可在表单中修改） */
  resolveDefaultPregnancyAtExam(
    expectedDate: string,
    examDate: string,
  ): { pregnancyWeek: number; pregnancyDay: number } {
    const status = computeDueDateStatus(
      expectedDate,
      parseLocalYmd(examDate),
    );
    return {
      pregnancyWeek: status.pregnancyWeek ?? 20,
      pregnancyDay: status.pregnancyDayInWeek ?? 0,
    };
  }

  private assertHasBiometry(dto: UpsertPrenatalUltrasoundDto): void {
    const has =
      dto.bpdMm != null ||
      dto.acMm != null ||
      dto.flMm != null ||
      dto.hcMm != null;
    if (!has) {
      throw new BusinessException(400, '请至少填写一项 B 超测量值');
    }
  }

  private async assertPrenatalBaby(
    userId: string,
    babyId: string,
    requireWritable: boolean,
  ): Promise<Baby> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    if (baby.birthDate) {
      if (requireWritable) {
        throw new BusinessException(
          400,
          '宝宝已出生，无法再添加孕期 B 超记录',
        );
      }
    } else if (!baby.expectedDate) {
      throw new BusinessException(400, '宝宝档案缺少预产期信息');
    }
    return baby;
  }

  private static toDecimal(value?: number): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    return String(value);
  }

  private static toView(
    record: PrenatalUltrasoundRecord,
  ): PrenatalUltrasoundRecordView {
    const formulaCode = record.formulaCode ?? 'none';
    return {
      id: record.id,
      examDate: record.examDate,
      pregnancyWeek: record.pregnancyWeek,
      pregnancyDay: record.pregnancyDay,
      bpdMm: toNumberOrNull(record.bpdMm),
      acMm: toNumberOrNull(record.acMm),
      flMm: toNumberOrNull(record.flMm),
      hcMm: toNumberOrNull(record.hcMm),
      efwGrams: record.efwGrams ?? null,
      efwPercentile: record.efwPercentile ?? null,
      bpdPercentile: record.bpdPercentile ?? null,
      acPercentile: record.acPercentile ?? null,
      flPercentile: record.flPercentile ?? null,
      hcPercentile: record.hcPercentile ?? null,
      formulaCode,
      formulaLabel: formulaDisplayName(
        formulaCode as 'hadlock_4' | 'hadlock_3' | 'shepard' | 'none',
      ),
      note: record.note ?? null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }
}
