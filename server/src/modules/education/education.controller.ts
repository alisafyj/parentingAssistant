/**
 * 早教模块 HTTP 接口。
 */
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
import { Public } from '../../common/decorators/public.decorator';
import { GameListQueryDto } from './dto/game-list-query.dto';
import { InteractPlanDto } from './dto/interact-plan.dto';
import { MyPlanQueryDto } from './dto/my-plan-query.dto';
import { WeeklyPlanQueryDto } from './dto/weekly-plan-query.dto';
import { EducationService } from './education.service';

@Controller('education')
export class EducationController {
  constructor(private readonly educationService: EducationService) {}

  /** 本周计划：进入早教 Tab1 时调用。 */
  @Get('weekly-plan')
  getWeeklyPlan(
    @CurrentUser() user: AuthUser,
    @Query() query: WeeklyPlanQueryDto,
  ) {
    return this.educationService.getWeeklyPlan(user.userId, query);
  }

  /** 游戏库：游客可浏览。 */
  /** 游戏库：游客可浏览；登录且传 babyId 时区分预产期预习态 */
  @Public()
  @Get('games')
  listGames(
    @Query() query: GameListQueryDto,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.educationService.listGames(query, user?.userId);
  }

  /** 游戏详情：游客可浏览，写操作在前端登录拦截。 */
  @Public()
  @Get('games/:id')
  getGame(@Param('id', ParseUUIDPipe) gameId: string) {
    return this.educationService.getGameDetail(gameId);
  }

  /** 我的计划：按日期返回 joined/interacted 项。 */
  @Get('my-plan')
  getMyPlan(@CurrentUser() user: AuthUser, @Query() query: MyPlanQueryDto) {
    return this.educationService.getMyPlan(user.userId, query);
  }

  /** 加入我的计划。 */
  @Post('plans/:id/join')
  joinPlan(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) planId: string,
  ) {
    return this.educationService.joinPlan(user.userId, planId);
  }

  /** 取消加入我的计划（joined → planned）。 */
  @Post('plans/:id/leave')
  leavePlan(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) planId: string,
  ) {
    return this.educationService.leavePlan(user.userId, planId);
  }

  /** 记录「我们玩过啦」。 */
  @Post('plans/:id/interact')
  interactPlan(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) planId: string,
    @Body() dto: InteractPlanDto,
  ) {
    return this.educationService.interactPlan(user.userId, planId, dto);
  }
}
