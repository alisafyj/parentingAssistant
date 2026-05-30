/**
 * 孕期内容与待产包 API。
 */
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { HospitalBagQueryDto } from './dto/hospital-bag-query.dto';
import { PatchHospitalBagDto } from './dto/patch-hospital-bag.dto';
import { PrenatalService } from './prenatal.service';

@Controller('prenatal')
@UseGuards(JwtAuthGuard)
export class PrenatalController {
  constructor(private readonly prenatalService: PrenatalService) {}

  @Get('edu-activities/:code')
  getEduActivity(@Param('code') code: string) {
    return this.prenatalService.getEduActivityByCode(code);
  }

  @Get('weeks/:week')
  getWeek(
    @CurrentUser() user: AuthUser,
    @Param('week', ParseIntPipe) week: number,
    @Query('babyId') babyId?: string,
  ) {
    return this.prenatalService.getWeekForUser(user.userId, week, babyId);
  }

  @Get('hospital-bag')
  getHospitalBag(
    @CurrentUser() user: AuthUser,
    @Query() query: HospitalBagQueryDto,
  ) {
    return this.prenatalService.getHospitalBag(user.userId, query.babyId);
  }

  @Patch('hospital-bag/:itemCode')
  patchHospitalBag(
    @CurrentUser() user: AuthUser,
    @Param('itemCode') itemCode: string,
    @Body() dto: PatchHospitalBagDto,
  ) {
    return this.prenatalService.patchHospitalBagItem(user.userId, itemCode, dto);
  }
}
