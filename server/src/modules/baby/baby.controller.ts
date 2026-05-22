import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CurrentUser,
  AuthUser,
} from '../../common/decorators/current-user.decorator';
import { BabyService } from './baby.service';
import { CreateBabyDto } from './dto/create-baby.dto';
import { UpdateBabyDto } from './dto/update-baby.dto';

@Controller('baby')
export class BabyController {
  constructor(private readonly babyService: BabyService) {}

  /**
   * 当前用户可访问的宝宝列表（首页初始化使用）
   * GET /api/baby
   */
  @Get()
  async list(@CurrentUser() user: AuthUser) {
    return this.babyService.listForUser(user.userId);
  }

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
   * 编辑宝宝档案（我的-宝宝档案编辑；仅 Owner）
   * PATCH /api/baby/:id
   */
  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateBabyDto,
  ) {
    return this.babyService.updateProfile(user.userId, id, dto);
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
