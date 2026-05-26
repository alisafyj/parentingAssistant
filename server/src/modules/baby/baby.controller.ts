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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { TosStorageService } from '../../common/media/tos-storage.service';
import {
  CurrentUser,
  AuthUser,
} from '../../common/decorators/current-user.decorator';
import { BusinessException } from '../../common/exceptions/business.exception';
import { BabyMemberRole } from './enums/baby-member-role.enum';
import { BabyService } from './baby.service';
import { CreateBabyDto } from './dto/create-baby.dto';
import { UpdateBabyDto } from './dto/update-baby.dto';

@Controller('baby')
export class BabyController {
  constructor(
    private readonly babyService: BabyService,
    private readonly tosStorage: TosStorageService,
  ) {}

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

  /**
   * 上传宝宝头像到 TOS（仅 Owner）
   * POST /api/baby/:id/avatar multipart field: file
   */
  @Post(':id/avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadAvatar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const profile = await this.babyService.getProfileForUser(id, user.userId);
    if (profile.role !== BabyMemberRole.OWNER) {
      throw new BusinessException(403, '仅宝宝档案拥有者可更换头像');
    }

    const uploaded = await this.tosStorage.uploadBabyAvatar(id, file);
    await this.babyService.updateAvatarUrl(user.userId, id, uploaded.url);
    return { url: uploaded.url };
  }

  /**
   * 获取宝宝完整档案（编辑页回填）
   * GET /api/baby/:id
   */
  @Get(':id')
  async getProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.babyService.getProfileForUser(id, user.userId);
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
}
