/**
 * 护理专题 API（游客可读）
 */
import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { CareService } from './care.service';
import { ListCareTopicsQueryDto } from './dto/list-care-topics-query.dto';
import { WeeklyPicksQueryDto } from './dto/weekly-picks-query.dto';

@Controller('care')
export class CareController {
  constructor(private readonly careService: CareService) {}

  @Public()
  @Get('topics')
  listTopics(
    @Query() query: ListCareTopicsQueryDto,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.careService.listTopics(query, user?.userId);
  }

  @Public()
  @Get('topics/weekly-picks')
  weeklyPicks(
    @Query() query: WeeklyPicksQueryDto,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.careService.getWeeklyPicks(query, user?.userId);
  }

  @Public()
  @Get('topics/:code')
  getTopic(
    @Param('code') code: string,
    @Query('babyId') babyId?: string,
    @Query('weekNumber') weekNumber?: string,
    @Query('pregnancyWeek') pregnancyWeek?: string,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.careService.getTopicDetail(
      code,
      user?.userId,
      babyId,
      weekNumber !== undefined ? Number(weekNumber) : undefined,
      pregnancyWeek !== undefined ? Number(pregnancyWeek) : undefined,
    );
  }
}
