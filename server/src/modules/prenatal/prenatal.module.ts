/**
 * 预产期模式：孕期周内容与待产包清单。
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { PrenatalChecklistRecord } from './entities/prenatal-checklist-record.entity';
import { PrenatalContentService } from './prenatal-content.service';
import { PrenatalController } from './prenatal.controller';
import { PrenatalService } from './prenatal.service';

@Module({
  imports: [
    BabyModule,
    TypeOrmModule.forFeature([PrenatalChecklistRecord]),
  ],
  controllers: [PrenatalController],
  providers: [PrenatalContentService, PrenatalService],
  exports: [PrenatalService, PrenatalContentService],
})
export class PrenatalModule {}
