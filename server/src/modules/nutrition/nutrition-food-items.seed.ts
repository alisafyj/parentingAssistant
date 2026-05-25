/**
 * 辅食食物库种子写入服务。
 *
 * 仅在 food_items 表为空时写入，避免覆盖后续运营维护的数据。
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FOOD_ITEM_SEED_ROWS,
  FOOD_ITEM_SEED_STATUS,
} from './data/food-items.seed';
import { FoodItem } from './entities/food-item.entity';

@Injectable()
export class NutritionFoodItemsSeedService implements OnModuleInit {
  private readonly logger = new Logger(NutritionFoodItemsSeedService.name);

  constructor(
    @InjectRepository(FoodItem)
    private readonly foodItemRepo: Repository<FoodItem>,
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.foodItemRepo.count();
    if (count > 0) {
      return;
    }

    const rows = FOOD_ITEM_SEED_ROWS.map((row) =>
      this.foodItemRepo.create({
        ...row,
        imageUrl: null,
        status: FOOD_ITEM_SEED_STATUS,
      }),
    );
    await this.foodItemRepo.save(rows);
    this.logger.log(`已写入 ${rows.length} 条辅食食物库种子数据`);
  }
}
