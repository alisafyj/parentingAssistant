import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  CurrentUser,
  AuthUser,
} from '../../common/decorators/current-user.decorator';
import { BabyService } from './baby.service';
import { CreateBabyDto } from './dto/create-baby.dto';

@Controller('baby')
export class BabyController {
  constructor(private readonly babyService: BabyService) {}

  /**
   * 创建宝宝档案（支持多胞胎同批；需登录）
   * POST /api/baby
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateBabyDto) {
    return this.babyService.createProfiles(user.userId, dto);
  }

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
