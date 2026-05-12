import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyMember } from './entities/baby-member.entity';
import { Baby } from './entities/baby.entity';
import { BabyController } from './baby.controller';
import { BabyService } from './baby.service';

@Module({
  imports: [TypeOrmModule.forFeature([Baby, BabyMember])],
  controllers: [BabyController],
  providers: [BabyService],
  exports: [BabyService],
})
export class BabyModule {}
