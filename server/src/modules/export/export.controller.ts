import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { CreateExportJobDto } from './dto/create-export-job.dto';
import { ExportService } from './export.service';

@Controller('export')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Post('baby/:babyId/jobs')
  createJob(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: CreateExportJobDto,
  ) {
    return this.exportService.createJob(user.userId, babyId, dto);
  }

  @Get('jobs/:jobId')
  getJob(
    @CurrentUser() user: AuthUser,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ) {
    return this.exportService.getJob(user.userId, jobId);
  }

  @Get('jobs/:jobId/download')
  @Header('Cache-Control', 'no-store')
  async downloadJob(
    @CurrentUser() user: AuthUser,
    @Param('jobId', ParseUUIDPipe) jobId: string,
  ): Promise<StreamableFile> {
    return this.exportService.downloadJob(user.userId, jobId);
  }
}
