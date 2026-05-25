import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { EXPORT_QUEUE, ExportService } from './export.service';

interface ExportJobPayload {
  jobId: string;
  babyName: string;
}

@Processor(EXPORT_QUEUE)
export class ExportProcessor {
  private readonly logger = new Logger(ExportProcessor.name);

  constructor(private readonly exportService: ExportService) {}

  @Process('process')
  async handleProcess(job: Job<ExportJobPayload>): Promise<void> {
    this.logger.log(`Processing export job ${job.data.jobId}`);
    await this.exportService.processJob(job.data.jobId, job.data.babyName);
  }
}
