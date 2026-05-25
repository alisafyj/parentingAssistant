import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { ReportModule } from '../report/report.module';
import { ExportJob } from './entities/export-job.entity';
import { EXPORT_QUEUE, ExportService } from './export.service';
import { ExportController } from './export.controller';
import { ExportProcessor } from './export.processor';

@Module({
  imports: [
    BabyModule,
    ReportModule,
    BullModule.registerQueue({ name: EXPORT_QUEUE }),
    TypeOrmModule.forFeature([ExportJob]),
  ],
  controllers: [ExportController],
  providers: [ExportService, ExportProcessor],
})
export class ExportModule {}
