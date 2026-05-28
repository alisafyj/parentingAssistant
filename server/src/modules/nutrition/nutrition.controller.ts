/**
 * 辅食搭建器 HTTP 接口。
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { CreateCustomFoodItemDto } from './dto/create-custom-food-item.dto';
import { EatMealPlanDto } from './dto/eat-meal-plan.dto';
import { FoodItemListQueryDto } from './dto/food-item-list-query.dto';
import { GenerateSolidFoodPlanDto } from './dto/generate-solid-food-plan.dto';
import { LogRetroactiveTrialDto } from './dto/log-retroactive-trial.dto';
import { MealPlanPhotoDto } from './dto/meal-plan-photo.dto';
import { SolidFoodTrialDetailQueryDto } from './dto/solid-food-trial-detail-query.dto';
import { SolidFoodTrialRecordsQueryDto } from './dto/solid-food-trial-records-query.dto';
import { SolidFoodWeeklyPlanQueryDto } from './dto/solid-food-weekly-plan-query.dto';
import { NutritionService } from './nutrition.service';

@Controller('nutrition')
export class NutritionController {
  constructor(private readonly nutritionService: NutritionService) {}

  /** 本周辅食计划：进入辅食搭建器首屏时调用。 */
  @Get('solid-food/weekly-plan')
  getWeeklyPlan(
    @CurrentUser() user: AuthUser,
    @Query() query: SolidFoodWeeklyPlanQueryDto,
  ) {
    return this.nutritionService.getWeeklyPlan(user.userId, query);
  }

  /** 重新生成本周计划，仅替换未打卡的系统生成计划。 */
  @Post('solid-food/weekly-plan/generate')
  generateWeeklyPlan(
    @CurrentUser() user: AuthUser,
    @Body() dto: GenerateSolidFoodPlanDto,
  ) {
    return this.nutritionService.generateWeeklyPlan(user.userId, dto);
  }

  /** 食物库：按宝宝月龄、分类或关键字筛选。 */
  @Get('solid-food/foods')
  listFoods(@CurrentUser() user: AuthUser, @Query() query: FoodItemListQueryDto) {
    return this.nutritionService.listFoods(user.userId, query);
  }

  /** 家长手动添加食物到库（名称去重，已存在则直接返回）。 */
  @Post('solid-food/foods/custom')
  createCustomFood(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateCustomFoodItemDto,
  ) {
    return this.nutritionService.createOrGetCustomFoodItem(user.userId, dto);
  }

  /** 已尝试食物列表（兼容旧版，建议改用 trial-records）。 */
  @Get('solid-food/tried-foods')
  getTriedFoods(
    @CurrentUser() user: AuthUser,
    @Query() query: SolidFoodWeeklyPlanQueryDto,
  ) {
    return this.nutritionService.getTriedFoods(user.userId, query);
  }

  /** 排敏记录：按食物聚合的尝试列表。 */
  @Get('solid-food/trial-records/detail')
  getTrialDetail(
    @CurrentUser() user: AuthUser,
    @Query() query: SolidFoodTrialDetailQueryDto,
  ) {
    return this.nutritionService.getTrialDetail(user.userId, query);
  }

  /** 排敏记录列表。 */
  @Get('solid-food/trial-records')
  getTrialRecords(
    @CurrentUser() user: AuthUser,
    @Query() query: SolidFoodTrialRecordsQueryDto,
  ) {
    return this.nutritionService.getTrialRecords(user.userId, query);
  }

  /** 食物库补录已尝试（支持最近 30 天内）。 */
  @Post('solid-food/trial-records/log')
  logRetroactiveTrial(
    @CurrentUser() user: AuthUser,
    @Body() dto: LogRetroactiveTrialDto,
  ) {
    return this.nutritionService.logRetroactiveTrial(user.userId, dto);
  }

  /** 标记计划已吃，并同步写入 feeding_records。 */
  @Post('solid-food/plans/:id/eat')
  eatPlan(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) planId: string,
    @Body() dto: EatMealPlanDto,
  ) {
    return this.nutritionService.eatPlan(user.userId, planId, dto);
  }

  /** 上传计划互动照片。 */
  @Post('solid-food/plans/:id/photo')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadPlanPhoto(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) planId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: MealPlanPhotoDto,
  ) {
    return this.nutritionService.uploadPlanPhoto(user.userId, planId, file, dto);
  }

  /** 删除计划互动照片。 */
  @Delete('solid-food/plans/:id/photo')
  deletePlanPhoto(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) planId: string,
  ) {
    return this.nutritionService.deletePlanPhoto(user.userId, planId);
  }
}
