import { Process, Processor } from '@nestjs/bull';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Job, Queue } from 'bull';
import { ReportService } from './report.service';

export const REPORT_WEEKLY_QUEUE = 'report-weekly';

@Injectable()
export class ReportWeeklyScheduler implements OnModuleInit {
  constructor(
    @InjectQueue(REPORT_WEEKLY_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.queue.add(
      'generate-all',
      {},
      {
        repeat: { cron: '0 6 * * 1' },
        jobId: 'weekly-report-cron',
        removeOnComplete: true,
        removeOnFail: false,
      },
    );
  }
}

@Processor(REPORT_WEEKLY_QUEUE)
export class ReportWeeklyProcessor {
  private readonly logger = new Logger(ReportWeeklyProcessor.name);

  constructor(private readonly reportService: ReportService) {}

  @Process('generate-all')
  async handleGenerateAll(_job: Job): Promise<void> {
    this.logger.log('Starting weekly report batch');
    await this.reportService.generateWeeklyForAllBabies();
  }
}
