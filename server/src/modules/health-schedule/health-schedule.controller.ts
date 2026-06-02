/**
 * 健康日程 HTTP 接口
 */
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { BabyScheduleQueryDto } from './dto/baby-schedule-query.dto';
import { BabyScheduleSummaryQueryDto } from './dto/baby-schedule-summary-query.dto';
import { CreateScheduleItemDto } from './dto/create-schedule-item.dto';
import { ListDefinitionsQueryDto } from './dto/list-definitions-query.dto';
import {
  PreviewPlanPreferencesDto,
  UpdatePlanPreferencesDto,
} from './dto/update-plan-preferences.dto';
import { UpdateScheduleItemDto } from './dto/update-schedule-item.dto';
import { UpcomingScheduleQueryDto } from './dto/upcoming-schedule-query.dto';
import { BabyService } from '../baby/baby.service';
import { HealthScheduleService } from './health-schedule.service';

@Controller('health-schedule')
export class HealthScheduleController {
  constructor(
    private readonly healthScheduleService: HealthScheduleService,
    private readonly babyService: BabyService,
  ) {}

  @Get('definitions')
  listDefinitions(
    @CurrentUser() user: AuthUser,
    @Query() query: ListDefinitionsQueryDto,
  ) {
    return this.healthScheduleService.listDefinitions(user.userId, query);
  }

  @Get('baby/items')
  listItems(@CurrentUser() user: AuthUser, @Query() query: BabyScheduleQueryDto) {
    return this.healthScheduleService.listItems(user.userId, query);
  }

  @Get('baby/:babyId/preferences')
  getPreferences(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
  ) {
    return this.healthScheduleService.getPlanPreferences(user.userId, babyId);
  }

  @Post('baby/:babyId/preferences/preview')
  previewPreferences(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: PreviewPlanPreferencesDto,
  ) {
    return this.healthScheduleService.previewPlanPreferences(
      user.userId,
      babyId,
      dto,
    );
  }

  @Patch('baby/:babyId/preferences')
  updatePreferences(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: UpdatePlanPreferencesDto,
  ) {
    return this.healthScheduleService.updatePlanPreferences(
      user.userId,
      babyId,
      dto,
    );
  }

  @Post('baby/:babyId/items')
  createItem(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Body() dto: CreateScheduleItemDto,
  ) {
    return this.healthScheduleService.createItem(user.userId, babyId, dto);
  }

  @Get('baby/summary')
  getSummary(
    @CurrentUser() user: AuthUser,
    @Query() query: BabyScheduleSummaryQueryDto,
  ) {
    return this.healthScheduleService.getBabySummary(user.userId, query.babyId);
  }

  @Get('baby/upcoming')
  getUpcoming(
    @CurrentUser() user: AuthUser,
    @Query() query: UpcomingScheduleQueryDto,
  ) {
    return this.healthScheduleService.getUpcoming(user.userId, query);
  }

  @Post('baby/:babyId/generate')
  async regenerate(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
  ) {
    const baby = await this.babyService.assertUserCanAccessBaby(
      babyId,
      user.userId,
    );
    if (!baby.birthDate) {
      return { ok: false, message: '宝宝尚未登记出生日期' };
    }
    await this.healthScheduleService.regenerateSchedule(babyId, baby.birthDate);
    return { ok: true };
  }

  @Patch('items/:itemId')
  updateItem(
    @CurrentUser() user: AuthUser,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: UpdateScheduleItemDto,
  ) {
    return this.healthScheduleService.updateItem(user.userId, itemId, dto);
  }
}
