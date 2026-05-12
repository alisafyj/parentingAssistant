import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { BabyService } from './baby.service';

@Controller('baby')
export class BabyController {
  constructor(private readonly babyService: BabyService) {}

  /**
   * 获取宝宝当前周龄（服务端日历与公式，避免前端时区作弊）
   * GET /api/baby/:id/week-age
   */
  @Get(':id/week-age')
  async getWeekAge(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.babyService.getWeekAgeForUser(id, user.userId);
  }
}
