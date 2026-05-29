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
import { AchieveMilestoneDto } from './dto/achieve-milestone.dto';
import { HomeDashboardQueryDto } from './dto/home-dashboard-query.dto';
import { HomeService } from './home.service';

@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  /**
   * 首页仪表盘聚合数据
   * GET /api/home/dashboard?babyId=&weekNumber=
   */
  @Get('dashboard')
  async dashboard(
    @CurrentUser() user: AuthUser,
    @Query() query: HomeDashboardQueryDto,
  ) {
    return this.homeService.getDashboard(user.userId, query);
  }

  /**
   * 父母一句话换一句（第一版不做服务端次数持久化）
   * GET /api/home/quote/refresh
   */
  @Get('quote/refresh')
  async refreshQuote(@Query('profileMode') profileMode?: 'due' | 'born') {
    return this.homeService.refreshQuote(
      Date.now(),
      profileMode === 'due' ? 'due' : 'born',
    );
  }

  /**
   * 首页里程碑「已发生」打卡
   * POST /api/home/baby/:babyId/milestones/:milestoneId/achieve
   */
  @Post('baby/:babyId/milestones/:milestoneId/achieve')
  async achieveMilestone(
    @CurrentUser() user: AuthUser,
    @Param('babyId', ParseUUIDPipe) babyId: string,
    @Param('milestoneId') milestoneId: string,
    @Body() dto: AchieveMilestoneDto,
  ) {
    return this.homeService.achieveMilestone(
      user.userId,
      babyId,
      milestoneId,
      dto,
    );
  }
}
