import {
  Injectable,
  Logger,
  OnModuleInit,
  StreamableFile,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import type { Queue } from 'bull';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { BabyService } from '../baby/baby.service';
import { BabyDataAggregationService } from '../report/baby-data-aggregation.service';
import {
  addDays,
  toYmd,
} from '../education/utils/weekly-plan-schedule.util';
import {
  CreateExportJobDto,
  type ExportJobView,
} from './dto/create-export-job.dto';
import { ExportJob } from './entities/export-job.entity';
import { ExportFileFormat } from './enums/export-file-format.enum';
import { ExportJobStatus } from './enums/export-job-status.enum';
import { ExportRangeType } from './enums/export-range-type.enum';

export const EXPORT_QUEUE = 'export';

/** 中文等非 ASCII 文件名需 RFC 5987，否则 Content-Disposition 会触发 ERR_INVALID_CHAR */
function buildContentDisposition(fileName: string): string {
  const asciiFallback =
    fileName.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_') || 'export';
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

function snapshotToCsv(snapshot: Record<string, unknown>): string {
  const lines = ['section,key,value'];
  const walk = (prefix: string, obj: unknown): void => {
    if (obj === null || obj === undefined) {
      lines.push(`${prefix},,`);
      return;
    }
    if (Array.isArray(obj)) {
      lines.push(`${prefix},count,${obj.length}`);
      obj.forEach((item, index) => {
        walk(`${prefix}[${index}]`, item);
      });
      return;
    }
    if (typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        if (typeof v === 'object' && v !== null) {
          walk(`${prefix}.${k}`, v);
        } else {
          lines.push(`${prefix},${k},"${String(v).replace(/"/g, '""')}"`);
        }
      }
      return;
    }
    lines.push(`${prefix},value,"${String(obj).replace(/"/g, '""')}"`);
  };
  walk('snapshot', snapshot);
  return lines.join('\n');
}

@Injectable()
export class ExportService implements OnModuleInit {
  private readonly logger = new Logger(ExportService.name);
  private storageDir = 'storage/exports';

  constructor(
    private readonly config: ConfigService,
    private readonly babyService: BabyService,
    private readonly aggregation: BabyDataAggregationService,
    @InjectRepository(ExportJob)
    private readonly jobRepo: Repository<ExportJob>,
    @InjectQueue(EXPORT_QUEUE) private readonly exportQueue: Queue,
  ) {}

  onModuleInit(): void {
    this.storageDir =
      this.config.get<string>('EXPORT_STORAGE_DIR') ?? 'storage/exports';
    if (!existsSync(this.storageDir)) {
      mkdirSync(this.storageDir, { recursive: true });
    }
  }

  async createJob(
    userId: string,
    babyId: string,
    dto: CreateExportJobDto,
  ): Promise<ExportJobView> {
    const baby = await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const { startDate, endDate } = this.resolveRange(dto);

    const job = await this.jobRepo.save(
      this.jobRepo.create({
        babyId,
        userId,
        rangeType: dto.rangeType,
        startDate,
        endDate,
        fileFormat: dto.fileFormat,
        status: ExportJobStatus.PENDING,
      }),
    );

    try {
      await this.exportQueue.add('process', {
        jobId: job.id,
        babyName: baby.name,
      });
    } catch (error) {
      this.logger.warn(
        `Export queue unavailable for job ${job.id}, processing inline`,
        error instanceof Error ? error.stack : error,
      );
      try {
        await this.processJob(job.id, baby.name);
      } catch (processError) {
        this.logger.error(
          `Inline export failed for job ${job.id}`,
          processError instanceof Error ? processError.stack : processError,
        );
      }
      const refreshed = await this.jobRepo.findOne({ where: { id: job.id } });
      if (refreshed) {
        return this.toView(refreshed);
      }
    }
    return this.toView(job);
  }

  async getJob(userId: string, jobId: string): Promise<ExportJobView> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job || job.userId !== userId) {
      throw new BusinessException(404, '导出任务不存在');
    }
    return this.toView(job);
  }

  async downloadJob(userId: string, jobId: string): Promise<StreamableFile> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job || job.userId !== userId) {
      throw new BusinessException(404, '导出任务不存在');
    }
    if (job.status !== ExportJobStatus.READY || !job.filePath) {
      throw new BusinessException(400, '文件尚未就绪');
    }
    if (!existsSync(job.filePath)) {
      throw new BusinessException(404, '导出文件已过期');
    }
    const stream = createReadStream(job.filePath);
    const fileName = job.fileName ?? 'export';
    return new StreamableFile(stream, {
      type: job.fileFormat === ExportFileFormat.JSON ? 'application/json' : 'text/csv',
      disposition: buildContentDisposition(fileName),
    });
  }

  async processJob(jobId: string, babyName: string): Promise<void> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) {
      return;
    }

    job.status = ExportJobStatus.PROCESSING;
    await this.jobRepo.save(job);

    try {
      const baby = await this.babyService.assertUserCanAccessBaby(
        job.babyId,
        job.userId,
      );
      const snapshot = await this.aggregation.aggregate(
        baby,
        job.startDate,
        job.endDate,
      );
      const ext = job.fileFormat === ExportFileFormat.JSON ? 'json' : 'csv';
      const fileName = `${babyName}_${job.startDate}_${job.endDate}.${ext}`;
      const filePath = join(this.storageDir, `${job.id}.${ext}`);

      if (job.fileFormat === ExportFileFormat.JSON) {
        writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8');
      } else {
        writeFileSync(
          filePath,
          snapshotToCsv(snapshot as unknown as Record<string, unknown>),
          'utf8',
        );
      }

      job.status = ExportJobStatus.READY;
      job.filePath = filePath;
      job.fileName = fileName;
      job.errorMessage = null;
      await this.jobRepo.save(job);
    } catch (error) {
      job.status = ExportJobStatus.FAILED;
      job.errorMessage =
        error instanceof Error ? error.message : '导出失败';
      await this.jobRepo.save(job);
      this.logger.error(`Export job ${jobId} failed`, error);
      throw error;
    }
  }

  private resolveRange(dto: CreateExportJobDto): {
    startDate: string;
    endDate: string;
  } {
    const today = new Date();
    const endDate = toYmd(today);
    if (dto.rangeType === ExportRangeType.LAST_7_DAYS) {
      return { startDate: toYmd(addDays(today, -6)), endDate };
    }
    if (dto.rangeType === ExportRangeType.LAST_30_DAYS) {
      return { startDate: toYmd(addDays(today, -29)), endDate };
    }
    if (!dto.startDate || !dto.endDate) {
      throw new BusinessException(400, '自定义导出需填写起止日期');
    }
    if (dto.startDate > dto.endDate) {
      throw new BusinessException(400, '开始日期不能晚于结束日期');
    }
    return { startDate: dto.startDate, endDate: dto.endDate };
  }

  private toView(job: ExportJob): ExportJobView {
    return {
      id: job.id,
      babyId: job.babyId,
      rangeType: job.rangeType,
      startDate: job.startDate,
      endDate: job.endDate,
      fileFormat: job.fileFormat,
      status: job.status,
      fileName: job.fileName ?? null,
      errorMessage: job.errorMessage ?? null,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
    };
  }
}
