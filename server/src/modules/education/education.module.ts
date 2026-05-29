/**
 * 早教模块。
 *
 * 管理游戏内容库、本周计划、我的计划与互动记录。
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { PrenatalModule } from '../prenatal/prenatal.module';
import { EducationGamesSeedService } from './education-games.seed';
import { EducationController } from './education.controller';
import { EducationService } from './education.service';
import { GameLog } from './entities/game-log.entity';
import { Game } from './entities/game.entity';
import { Plan } from './entities/plan.entity';

@Module({
  imports: [
    BabyModule,
    PrenatalModule,
    TypeOrmModule.forFeature([Game, Plan, GameLog]),
  ],
  controllers: [EducationController],
  providers: [EducationService, EducationGamesSeedService],
  exports: [EducationService],
})
export class EducationModule {}
