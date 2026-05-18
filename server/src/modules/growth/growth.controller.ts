import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { CreateFeedingRecordDto } from './dto/create-feeding-record.dto';
import { CreateGrowthRecordDto } from './dto/create-growth-record.dto';
import { CreateSleepRecordDto } from './dto/create-sleep-record.dto';
import { GrowthDashboardQueryDto } from './dto/growth-dashboard-query.dto';
import { GrowthService } from './growth.service';

@Controller('growth')
export class GrowthController {
  constructor(private readonly growthService: GrowthService) {}

  /**
   * 成长管理首屏聚合数据
   * GET /api/growth/dashboard?babyId=
   */
  @Get('dashboard')
  async dashboard(
    @CurrentUser() user: AuthUser,
    @Query() query: GrowthDashboardQueryDto,
  ) {
    return this.growthService.getDashboard(user.userId, query);
  }

  /**
   * 记录本次喂养
   * POST /api/growth/baby/:babyId/feeding-records
   */
  @Post('baby/:babyId/feeding-records')
  async createFeedingRecord(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: CreateFeedingRecordDto,
  ) {
    return this.growthService.createFeedingRecord(user.userId, babyId, dto);
  }

  /**
   * 记录睡眠/补录睡眠
   * POST /api/growth/baby/:babyId/sleep-records
   */
  @Post('baby/:babyId/sleep-records')
  async createSleepRecord(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: CreateSleepRecordDto,
  ) {
    return this.growthService.createSleepRecord(user.userId, babyId, dto);
  }

  /**
   * 添加或更新某日生长数据
   * POST /api/growth/baby/:babyId/growth-records
   */
  @Post('baby/:babyId/growth-records')
  async createGrowthRecord(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: CreateGrowthRecordDto,
  ) {
    return this.growthService.createGrowthRecord(user.userId, babyId, dto);
  }
}
