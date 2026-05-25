import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { BabyService } from '../baby/baby.service';
import { Baby } from '../baby/entities/baby.entity';
import {
  addDays,
  startOfWeekMonday,
  toYmd,
} from '../education/utils/weekly-plan-schedule.util';
import {
  BabyDataAggregationService,
  type BabyPeriodSnapshot,
} from './baby-data-aggregation.service';
import { ReportListQueryDto } from './dto/report-list-query.dto';
import { ReportRecord } from './entities/report-record.entity';
import { ReportStatus } from './enums/report-status.enum';
import { ReportType } from './enums/report-type.enum';

export interface ReportSummaryView {
  id: string;
  reportType: ReportType;
  weekNumber: number | null;
  periodStart: string;
  periodEnd: string;
  title: string;
  summary: string | null;
  createdAt: string;
}

export interface ReportDetailView extends ReportSummaryView {
  snapshot: BabyPeriodSnapshot;
}

function buildSummary(snapshot: BabyPeriodSnapshot): string {
  const parts: string[] = [];
  if (snapshot.feeding.totalCount > 0) {
    parts.push(`本周记录喂养 ${snapshot.feeding.totalCount} 次`);
  }
  if (snapshot.sleep.totalMinutes > 0) {
    parts.push(`睡眠约 ${Math.round(snapshot.sleep.totalMinutes / 60)} 小时`);
  }
  if (snapshot.milestones.length > 0) {
    parts.push(`新达成里程碑 ${snapshot.milestones.length} 项`);
  }
  if (snapshot.earlyEducation.interactionCount > 0) {
    parts.push(`早教互动 ${snapshot.earlyEducation.interactionCount} 次`);
  }
  if (parts.length === 0) {
    return '本周尚未记录成长数据，建议从喂养、睡眠或里程碑开始补录。';
  }
  return `${parts.join('，')}。`;
}

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    private readonly babyService: BabyService,
    private readonly aggregation: BabyDataAggregationService,
    @InjectRepository(ReportRecord)
    private readonly reportRepo: Repository<ReportRecord>,
    @InjectRepository(Baby)
    private readonly babyRepo: Repository<Baby>,
  ) {}

  async getLatestWeekly(
    userId: string,
    babyId: string,
  ): Promise<ReportSummaryView | null> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const report = await this.reportRepo.findOne({
      where: { babyId, reportType: ReportType.WEEKLY, status: ReportStatus.READY },
      order: { periodEnd: 'DESC' },
    });
    return report ? this.toSummary(report) : null;
  }

  async listReports(
    userId: string,
    babyId: string,
    query: ReportListQueryDto,
  ): Promise<{ items: ReportSummaryView[]; total: number }> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [items, total] = await this.reportRepo.findAndCount({
      where: { babyId, status: ReportStatus.READY },
      order: { periodEnd: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items: items.map((r) => this.toSummary(r)), total };
  }

  async getReportDetail(
    userId: string,
    babyId: string,
    reportId: string,
  ): Promise<ReportDetailView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const report = await this.reportRepo.findOne({
      where: { id: reportId, babyId },
    });
    if (!report) {
      throw new BusinessException(404, '报告不存在');
    }
    return this.toDetail(report);
  }

  /** Bull 定时任务：为所有已出生宝宝生成上一自然周周报 */
  async generateWeeklyForAllBabies(): Promise<number> {
    const babies = await this.babyRepo
      .createQueryBuilder('baby')
      .where('baby.birth_date IS NOT NULL')
      .andWhere('baby.deleted_at IS NULL')
      .getMany();

    let count = 0;
    for (const baby of babies) {
      const created = await this.generateWeeklyForBaby(baby);
      if (created) {
        count += 1;
      }
    }
    this.logger.log(`Weekly reports generated: ${count}/${babies.length}`);
    return count;
  }

  async generateWeeklyForBaby(baby: Baby): Promise<boolean> {
    if (!baby.birthDate) {
      return false;
    }

    const { periodStart, periodEnd } = this.previousCalendarWeek();
    const exists = await this.reportRepo.exist({
      where: {
        babyId: baby.id,
        reportType: ReportType.WEEKLY,
        periodStart,
        periodEnd,
      },
    });
    if (exists) {
      return false;
    }

    const snapshot = await this.aggregation.aggregate(
      baby,
      periodStart,
      periodEnd,
    );
    const weekAge = computeWeekAge(
      baby.birthDate,
      new Date(`${periodEnd}T12:00:00`),
    );
    const title = `第${weekAge.weekNumber}周成长简报`;
    const summary = buildSummary(snapshot);

    await this.reportRepo.save(
      this.reportRepo.create({
        babyId: baby.id,
        reportType: ReportType.WEEKLY,
        weekNumber: weekAge.weekNumber,
        periodStart,
        periodEnd,
        title,
        summary,
        snapshot: snapshot as unknown as Record<string, unknown>,
        status: ReportStatus.READY,
      }),
    );
    return true;
  }

  /** 上一完整自然周：上周一至上周日 */
  previousCalendarWeek(): { periodStart: string; periodEnd: string } {
    const thisMonday = startOfWeekMonday(new Date());
    const lastMonday = addDays(thisMonday, -7);
    const lastSunday = addDays(lastMonday, 6);
    return {
      periodStart: toYmd(lastMonday),
      periodEnd: toYmd(lastSunday),
    };
  }

  private toSummary(report: ReportRecord): ReportSummaryView {
    return {
      id: report.id,
      reportType: report.reportType,
      weekNumber: report.weekNumber ?? null,
      periodStart: report.periodStart,
      periodEnd: report.periodEnd,
      title: report.title,
      summary: report.summary ?? null,
      createdAt: report.createdAt.toISOString(),
    };
  }

  private toDetail(report: ReportRecord): ReportDetailView {
    return {
      ...this.toSummary(report),
      snapshot: report.snapshot as unknown as BabyPeriodSnapshot,
    };
  }
}
