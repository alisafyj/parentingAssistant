/**
 * 辅食模块。
 *
 * 管理食物库、本周辅食计划、已吃打卡与已尝试食物。
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { MediaModule } from '../media/media.module';
import { FeedingRecord } from '../feeding/entities/feeding-record.entity';
import { FoodItem } from './entities/food-item.entity';
import { MealPlan } from './entities/meal-plan.entity';
import { NutritionController } from './nutrition.controller';
import { NutritionFoodItemsSeedService } from './nutrition-food-items.seed';
import { NutritionService } from './nutrition.service';

@Module({
  imports: [
    BabyModule,
    MediaModule,
    TypeOrmModule.forFeature([FoodItem, MealPlan, FeedingRecord]),
  ],
  controllers: [NutritionController],
  providers: [NutritionService, NutritionFoodItemsSeedService],
  exports: [NutritionService],
})
export class NutritionModule {}
