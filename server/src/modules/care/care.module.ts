/**
 * 护理内容域模块
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { Game } from '../education/entities/game.entity';
import { CareContentService } from './care-content.service';
import { CareController } from './care.controller';
import { CareService } from './care.service';

@Module({
  imports: [BabyModule, TypeOrmModule.forFeature([Game])],
  controllers: [CareController],
  providers: [CareContentService, CareService],
  exports: [CareService, CareContentService],
})
export class CareModule {}
