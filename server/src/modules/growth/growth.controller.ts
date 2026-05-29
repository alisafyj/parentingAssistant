import {
  Body,
  Controller,
  Delete,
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
import { AchieveMilestoneDto } from './dto/achieve-milestone.dto';
import { CreateFeedingRecordDto } from './dto/create-feeding-record.dto';
import { CreateGrowthRecordDto } from './dto/create-growth-record.dto';
import { CreateSleepRecordDto } from './dto/create-sleep-record.dto';
import { GrowthDashboardQueryDto } from './dto/growth-dashboard-query.dto';
import { MilestoneTreeQueryDto } from './dto/milestone-tree-query.dto';
import { SleepPatternQueryDto } from './dto/sleep-pattern-query.dto';
import { UpsertPrenatalUltrasoundDto } from './dto/upsert-prenatal-ultrasound.dto';
import { GrowthService } from './growth.service';
import { MilestoneService } from './milestone.service';
import { PrenatalUltrasoundService } from './prenatal-ultrasound.service';

@Controller('growth')
export class GrowthController {
  constructor(
    private readonly growthService: GrowthService,
    private readonly milestoneService: MilestoneService,
    private readonly prenatalUltrasound: PrenatalUltrasoundService,
  ) {}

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
  /**
   * 孕期 B 超记录列表（预产期模式）
   */
  @Get('baby/:babyId/prenatal-ultrasound-records')
  async listPrenatalUltrasound(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
  ) {
    return this.prenatalUltrasound.listRecords(user.userId, babyId);
  }

  @Get('baby/:babyId/prenatal-ultrasound-records/:recordId')
  async getPrenatalUltrasound(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
  ) {
    return this.prenatalUltrasound.getRecord(
      user.userId,
      babyId,
      recordId,
    );
  }

  @Post('baby/:babyId/prenatal-ultrasound-records')
  async upsertPrenatalUltrasound(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: UpsertPrenatalUltrasoundDto,
  ) {
    return this.prenatalUltrasound.upsertRecord(user.userId, babyId, dto);
  }

  @Delete('baby/:babyId/prenatal-ultrasound-records/:recordId')
  async deletePrenatalUltrasound(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
  ) {
    await this.prenatalUltrasound.deleteRecord(
      user.userId,
      babyId,
      recordId,
    );
    return { success: true };
  }

  @Post('baby/:babyId/growth-records')
  async createGrowthRecord(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: CreateGrowthRecordDto,
  ) {
    return this.growthService.createGrowthRecord(user.userId, babyId, dto);
  }

  /**
   * 睡眠规律周视图
   * GET /api/growth/baby/:babyId/sleep-pattern?weekOffset=
   */
  @Get('baby/:babyId/sleep-pattern')
  async sleepPattern(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Query() query: SleepPatternQueryDto,
  ) {
    return this.growthService.getSleepPattern(
      user.userId,
      babyId,
      query.weekOffset ?? 0,
    );
  }

  /**
   * 获取宝宝里程碑技能树
   * GET /api/growth/baby/:babyId/milestones/tree
   */
  @Get('baby/:babyId/milestones/tree')
  async milestoneTree(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Query() query: MilestoneTreeQueryDto,
  ) {
    return this.milestoneService.getTree(user.userId, babyId, query);
  }

  /**
   * 点亮里程碑节点
   * POST /api/growth/baby/:babyId/milestones/:milestoneId/achieve
   */
  @Post('baby/:babyId/milestones/:milestoneId/achieve')
  async achieveMilestone(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Param('milestoneId') milestoneId: string,
    @Body() dto: AchieveMilestoneDto,
  ) {
    return this.milestoneService.achieveMilestone(
      user.userId,
      babyId,
      milestoneId,
      dto,
    );
  }
}
