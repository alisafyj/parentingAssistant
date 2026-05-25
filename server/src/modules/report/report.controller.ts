import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { ReportListQueryDto } from './dto/report-list-query.dto';
import { ReportService } from './report.service';

@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Get('baby/:babyId/weekly/latest')
  getLatestWeekly(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
  ) {
    return this.reportService.getLatestWeekly(user.userId, babyId);
  }

  @Get('baby/:babyId/reports')
  listReports(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Query() query: ReportListQueryDto,
  ) {
    return this.reportService.listReports(user.userId, babyId, query);
  }

  @Get('baby/:babyId/reports/:reportId')
  getReportDetail(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Param('reportId', ParseUUIDPipe) reportId: string,
  ) {
    return this.reportService.getReportDetail(user.userId, babyId, reportId);
  }
}
